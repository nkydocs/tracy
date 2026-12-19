<?php
/**
 * Tracy — Structured Source Parsers & Monthly Metrics Aggregator.
 *
 * Parses uploaded files into typed records instead of treating them as flat
 * text blobs:
 *   - `.csv` expense/activity rows (dates, categories, numeric amounts, energy)
 *   - `.ics` calendar VEVENT blocks (start/end timestamps, late-night flags)
 *   - `.md` / `.txt` journal notes, project logs, and retrospectives
 *
 * Strictly skips `[PRIVATE]...[/PRIVATE]` blocks and `#private` lines so
 * sensitive entries never leak into analytics digests or citations.
 */
declare(strict_types=1);

const TRACY_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Resolve a 1-based month index (1..12) from an ISO date, ICS timestamp, or name.
 */
function parse_month_index(string $text): ?int
{
    if (preg_match('/20\d{2}-(\d{2})-\d{2}/', $text, $m)) {
        $n = (int)$m[1];
        return ($n >= 1 && $n <= 12) ? $n : null;
    }
    if (preg_match('/20\d{2}(\d{2})\d{2}T?\d{0,6}/', $text, $m)) {
        $n = (int)$m[1];
        return ($n >= 1 && $n <= 12) ? $n : null;
    }
    if (preg_match('/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\b/i', $text, $m)) {
        $map = [
            'jan' => 1, 'feb' => 2, 'mar' => 3, 'apr' => 4,
            'may' => 5, 'jun' => 6, 'jul' => 7, 'aug' => 8,
            'sep' => 9, 'sept' => 9, 'oct' => 10, 'nov' => 11, 'dec' => 12,
        ];
        return $map[strtolower($m[1])] ?? null;
    }
    return null;
}

/**
 * Parse a single CSV line handling quoted commas cleanly.
 *
 * @return array<int,string>
 */
function split_csv_row(string $line): array
{
    return array_map(
        static fn($v) => trim((string)$v),
        str_getcsv($line, ',', '"', '\\')
    );
}

/**
 * Parse uploaded workspace sources into structured records, monthly metrics,
 * category totals, and a compact privacy-safe evidence digest for Gemini.
 *
 * @param array<int,array<string,mixed>> $sources
 * @return array<string,mixed>
 */
function parse_workspace_sources(array $sources): array
{
    $entries = [];       // Non-private line-level indexed entries
    $calendarEvents = [];
    $expenses = [];
    $catTotals = [];
    $monthlyBuckets = [];

    for ($m = 1; $m <= 12; $m++) {
        $monthlyBuckets[$m] = [
            'month' => TRACY_MONTHS[$m - 1],
            'monthIndex' => $m,
            'energySamples' => [],
            'stressHits' => 0,
            'positiveHits' => 0,
            'lateMeetings' => 0,
            'meetings' => 0,
            'shipped' => 0,
            'spend' => 0.0,
            'sourceIds' => [],
            'recordCount' => 0,
            'highlight' => '',
        ];
    }

    $stressWords = '/late[- ]night|burnout|exhaust|slump|scope creep|chaos|emergency|brain fog|stress|guilty|overwhelmed|tired|coffee|hotfix|incident|missed/i';
    $positiveWords = '/shipped|launched|turning point|hired|delegat|deep work|liberating|grateful|weekend offline|bounced back|paying|milestone|incident-free|faster|best|cut regression|curtain/i';
    $shipWords = '/shipped|launched|completed|released|delivered|merged|beta|kit|spec|adopted/i';

    foreach ($sources as $src) {
        if (!empty($src['isPrivate'])) {
            continue;
        }
        $srcId = (string)($src['id'] ?? 'src');
        $srcName = (string)($src['name'] ?? 'file');
        $kind = (string)($src['kind'] ?? 'note');
        $content = (string)($src['content'] ?? '');
        $lines = preg_split('/\r?\n/', $content) ?: [];

        // Detect ICS calendar blocks
        if ($kind === 'calendar' || str_ends_with(strtolower($srcName), '.ics')) {
            $inEvent = false;
            $ev = [];
            foreach ($lines as $idx => $raw) {
                $trim = trim($raw);
                if (strcasecmp($trim, 'BEGIN:VEVENT') === 0) {
                    $inEvent = true;
                    $ev = ['lineStart' => $idx + 1, 'sourceId' => $srcId, 'sourceName' => $srcName];
                } elseif ($inEvent && preg_match('/^DTSTART[^:]*:(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/i', $trim, $dm)) {
                    $ev['date'] = "{$dm[1]}-{$dm[2]}-{$dm[3]}";
                    $ev['monthIndex'] = (int)$dm[2];
                    $ev['hour'] = isset($dm[4]) ? (int)$dm[4] : 10;
                    $ev['lateNight'] = ($ev['hour'] >= 19 || $ev['hour'] < 6);
                } elseif ($inEvent && preg_match('/^SUMMARY:(.+)$/i', $trim, $sm)) {
                    $ev['summary'] = trim($sm[1]);
                    $ev['lineEnd'] = $idx + 1;
                } elseif ($inEvent && preg_match('/^DESCRIPTION:(.+)$/i', $trim, $desc)) {
                    $ev['description'] = trim($desc[1]);
                } elseif ($inEvent && strcasecmp($trim, 'END:VEVENT') === 0) {
                    if (!empty($ev['summary'])) {
                        $text = $ev['summary'] . ' ' . ($ev['description'] ?? '');
                        if (stripos($text, '[PRIVATE]') === false && stripos($text, '#private') === false) {
                            $calendarEvents[] = $ev;
                            $mi = $ev['monthIndex'] ?? parse_month_index($ev['date'] ?? '');
                            if ($mi !== null && isset($monthlyBuckets[$mi])) {
                                $b = &$monthlyBuckets[$mi];
                                $b['meetings']++;
                                $b['recordCount']++;
                                $b['sourceIds'][$srcId] = true;
                                if (!empty($ev['lateNight']) || preg_match('/late|night|war room|emergency/i', $text)) {
                                    $b['lateMeetings']++;
                                    $b['stressHits']++;
                                }
                                if (preg_match($shipWords, $text)) {
                                    $b['shipped']++;
                                }
                                if ($b['highlight'] === '') {
                                    $b['highlight'] = mb_substr($ev['summary'], 0, 72);
                                }
                                unset($b);
                            }
                            $entries[] = [
                                'sourceId' => $srcId,
                                'sourceName' => $srcName,
                                'lineStart' => (int)($ev['lineStart'] ?? 1),
                                'lineEnd' => (int)($ev['lineEnd'] ?? ($ev['lineStart'] ?? 1)),
                                'date' => (string)($ev['date'] ?? ''),
                                'monthIndex' => $mi,
                                'kind' => 'calendar',
                                'text' => trim($ev['summary'] . (!empty($ev['description']) ? ' — ' . $ev['description'] : '')),
                            ];
                        }
                    }
                    $inEvent = false;
                    $ev = [];
                }
            }
            continue;
        }

        // Detect CSV expense / activity files
        if ($kind === 'csv' || str_ends_with(strtolower($srcName), '.csv')) {
            $headers = [];
            $inPriv = false;
            foreach ($lines as $idx => $raw) {
                $trim = trim($raw);
                if ($trim === '') continue;
                if (stripos($trim, '[PRIVATE]') !== false) $inPriv = true;
                if ($inPriv || stripos($trim, '#private') !== false) {
                    if (stripos($trim, '[/PRIVATE]') !== false) $inPriv = false;
                    continue;
                }
                if (count($headers) === 0) {
                    $headers = array_map('strtolower', split_csv_row($trim));
                    continue;
                }
                $cols = split_csv_row($trim);
                $row = [];
                foreach ($headers as $ci => $h) {
                    $row[$h] = $cols[$ci] ?? '';
                }
                $date = (string)($row['date'] ?? '');
                $mi = parse_month_index($date !== '' ? $date : $trim);
                $category = (string)($row['category'] ?? ($row['type'] ?? 'General'));
                $item = (string)($row['item'] ?? ($row['title'] ?? ($row['description'] ?? implode(' · ', array_slice($cols, 0, 3)))));
                $amountRaw = (string)($row['amount_inr'] ?? ($row['amount'] ?? ($row['cost'] ?? ($row['spend'] ?? '0'))));
                $amount = (float)preg_replace('/[^0-9.\-]/', '', $amountRaw);
                $energyRaw = (string)($row['energy_after'] ?? ($row['energy'] ?? ($row['mood'] ?? '')));
                $energyVal = $energyRaw !== '' && is_numeric($energyRaw) ? max(0, min(100, (int)$energyRaw)) : null;
                $note = (string)($row['note'] ?? '');

                $expenses[] = [
                    'sourceId' => $srcId,
                    'sourceName' => $srcName,
                    'lineStart' => $idx + 1,
                    'date' => $date,
                    'monthIndex' => $mi,
                    'category' => $category,
                    'item' => $item,
                    'amount' => $amount,
                    'energy' => $energyVal,
                    'note' => $note,
                ];
                $catTotals[$category] = ($catTotals[$category] ?? 0.0) + $amount;

                if ($mi !== null && isset($monthlyBuckets[$mi])) {
                    $b = &$monthlyBuckets[$mi];
                    $b['spend'] += $amount;
                    $b['recordCount']++;
                    $b['sourceIds'][$srcId] = true;
                    if ($energyVal !== null) {
                        $b['energySamples'][] = $energyVal;
                    }
                    if (preg_match('/stress|late|unused|redundant|impulse|forgot/i', $category . ' ' . $item . ' ' . $note)) {
                        $b['stressHits']++;
                    }
                    if (preg_match('/roi|best|delegat|enabled|learning|product/i', $category . ' ' . $note)) {
                        $b['positiveHits']++;
                    }
                    unset($b);
                }
                $entries[] = [
                    'sourceId' => $srcId,
                    'sourceName' => $srcName,
                    'lineStart' => $idx + 1,
                    'lineEnd' => $idx + 1,
                    'date' => $date,
                    'monthIndex' => $mi,
                    'kind' => 'csv',
                    'text' => mb_substr($trim, 0, 180),
                ];
            }
            continue;
        }

        // Parse Markdown / journal / project logs / retrospectives
        $inPriv = false;
        foreach ($lines as $idx => $raw) {
            $trim = trim($raw);
            if ($trim === '') continue;
            if (stripos($trim, '[PRIVATE]') !== false) $inPriv = true;
            if ($inPriv || stripos($trim, '#private') !== false) {
                if (stripos($trim, '[/PRIVATE]') !== false) $inPriv = false;
                continue;
            }
            $date = '';
            if (preg_match('/(20\d{2}-\d{2}-\d{2})/', $trim, $dm)) {
                $date = $dm[1];
            }
            $isGapWarning = (bool)preg_match('/missing data|evidence for .+ is thin|incomplete|lost in slack/i', $trim);
            $mi = $date !== ''
                ? parse_month_index($date)
                : ($isGapWarning ? null : parse_month_index($trim));
            if ($mi !== null && isset($monthlyBuckets[$mi])) {
                $b = &$monthlyBuckets[$mi];
                $b['recordCount']++;
                $b['sourceIds'][$srcId] = true;
                if (preg_match($stressWords, $trim)) $b['stressHits']++;
                if (preg_match($positiveWords, $trim)) $b['positiveHits']++;
                if (preg_match($shipWords, $trim)) $b['shipped']++;
                if ($b['highlight'] === '' && !str_starts_with($trim, '#')) {
                    $b['highlight'] = mb_substr($trim, 0, 72);
                }
                unset($b);
            }
            if (!str_starts_with($trim, '#') || str_contains($trim, '2026')) {
                $entries[] = [
                    'sourceId' => $srcId,
                    'sourceName' => $srcName,
                    'lineStart' => $idx + 1,
                    'lineEnd' => $idx + 1,
                    'date' => $date,
                    'monthIndex' => $mi,
                    'kind' => $kind,
                    'text' => mb_substr($trim, 0, 180),
                ];
            }
        }
    }

    // Build normalized Jan..Dec MonthlyMetric array
    $monthly = [];
    $thinMonths = [];
    foreach ($monthlyBuckets as $mi => $b) {
        $srcCount = count($b['sourceIds']);
        $isThin = ($b['recordCount'] <= 1) && ($b['spend'] <= 0);
        if ($isThin) {
            $thinMonths[] = $b['month'];
        }

        if (count($b['energySamples']) > 0) {
            $avgEnergy = array_sum($b['energySamples']) / count($b['energySamples']);
            $energy = (int)max(15, min(98, round($avgEnergy + ($b['positiveHits'] * 3) - ($b['stressHits'] * 5))));
        } else {
            $energy = (int)max(20, min(95, 62 + ($b['positiveHits'] * 8) - ($b['stressHits'] * 10)));
        }
        $load = (int)max(15, min(99, 32 + ($b['meetings'] * 12) + ($b['lateMeetings'] * 14) + ($b['stressHits'] * 9)));
        if ($isThin) {
            $energy = 50;
            $load = 25;
        }

        $monthly[] = [
            'month' => $b['month'],
            'monthIndex' => $mi,
            'energy' => $energy,
            'load' => $load,
            'spend' => round($b['spend'], 2),
            'meetings' => $b['meetings'],
            'shipped' => $b['shipped'],
            'sourceCount' => $srcCount,
            'thinEvidence' => $isThin,
            'highlight' => $b['highlight'] !== '' ? $b['highlight'] : ($isThin ? 'Sparse logs — upload more files for this month' : ''),
        ];
    }

    arsort($catTotals);

    return [
        'entries' => $entries,
        'calendarEvents' => $calendarEvents,
        'expenses' => $expenses,
        'categoryTotals' => $catTotals,
        'monthly' => $monthly,
        'thinMonths' => $thinMonths,
        'stats' => [
            'publicSources' => count(array_filter($sources, static fn($s) => empty($s['isPrivate']))),
            'privateSources' => count(array_filter($sources, static fn($s) => !empty($s['isPrivate']))),
            'totalEntries' => count($entries),
            'calendarEvents' => count($calendarEvents),
            'expenseRows' => count($expenses),
            'totalSpend' => round(array_sum($catTotals), 2),
        ],
    ];
}

/**
 * Format parsed structured stats + numbered non-private source lines for Gemini.
 *
 * @param array<string,mixed> $parsed
 */
function build_structured_digest(array $parsed, string $currency = '₹'): string
{
    $lines = [];
    $s = $parsed['stats'] ?? [];
    $lines[] = sprintf(
        'STRUCTURED STATS: %d public sources, %d private excluded, %d entries, %d calendar events, %d expense rows, total spend %s%s.',
        (int)($s['publicSources'] ?? 0),
        (int)($s['privateSources'] ?? 0),
        (int)($s['totalEntries'] ?? 0),
        (int)($s['calendarEvents'] ?? 0),
        (int)($s['expenseRows'] ?? 0),
        $currency,
        number_format((float)($s['totalSpend'] ?? 0))
    );

    if (!empty($parsed['categoryTotals'])) {
        $cats = [];
        foreach (array_slice($parsed['categoryTotals'], 0, 8, true) as $cat => $amt) {
            $cats[] = sprintf('%s=%s%s', $cat, $currency, number_format((float)$amt));
        }
        $lines[] = 'SPEND BY CATEGORY: ' . implode(', ', $cats);
    }

    if (!empty($parsed['thinMonths'])) {
        $lines[] = 'THIN EVIDENCE MONTHS (<=1 record): ' . implode(', ', $parsed['thinMonths']);
    }

    $lines[] = '';
    $lines[] = 'MONTHLY METRICS:';
    foreach ($parsed['monthly'] ?? [] as $m) {
        $lines[] = sprintf(
            '%s: energy=%d load=%d spend=%s%s meetings=%d shipped=%d sources=%d thin=%s',
            $m['month'],
            $m['energy'],
            $m['load'],
            $currency,
            number_format((float)$m['spend']),
            $m['meetings'],
            $m['shipped'],
            $m['sourceCount'],
            $m['thinEvidence'] ? 'yes' : 'no'
        );
    }

    $lines[] = '';
    $lines[] = 'NON-PRIVATE EVIDENCE LINES (cite EXACT sourceId and lineStart):';
    foreach (array_slice($parsed['entries'] ?? [], 0, 140) as $e) {
        $lines[] = sprintf(
            '[%s|%s:L%d%s] %s',
            $e['sourceId'],
            $e['sourceName'],
            $e['lineStart'],
            !empty($e['date']) ? '|' . $e['date'] : '',
            $e['text']
        );
    }

    return implode("\n", $lines);
}
