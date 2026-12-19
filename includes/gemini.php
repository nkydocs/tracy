<?php
/**
 * Tracy — Google Gemini Interactions API Client, Cache & Rate Limiter.
 *
 * Uses native PHP cURL against `POST /v1beta/interactions` (zero Composer SDK
 * bloat). Includes:
 *   - SHA-256 content-hashed memoization stored in the `aiCache` collection
 *   - Sliding-window per-user rate limiting to protect quota
 *   - Safe JSON extraction from markdown-fenced LLM outputs
 */
declare(strict_types=1);

/**
 * Call Gemini Interactions API via native cURL.
 *
 * @return array{ok:bool,status:int,latencyMs:int,text?:string,error?:string}
 */
function call_gemini(string $apiKey, string $model, string $rev, string $sys, string $input, int $timeoutSec = 55): array
{
    $ch = curl_init('https://generativelanguage.googleapis.com/v1beta/interactions');
    $t0 = microtime(true);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            'x-goog-api-key: ' . $apiKey,
            'Content-Type: application/json',
            'Api-Revision: ' . ($rev ?: '2026-05-20'),
        ],
        CURLOPT_POSTFIELDS => json_encode([
            'model' => $model ?: 'gemini-4-hydrogen',
            'system_instruction' => $sys,
            'input' => $input,
        ], JSON_UNESCAPED_UNICODE),
        CURLOPT_TIMEOUT => $timeoutSec,
        CURLOPT_CONNECTTIMEOUT => 10,
    ]);

    $raw = curl_exec($ch);
    $err = curl_error($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $ms = (int)round((microtime(true) - $t0) * 1000);
    curl_close($ch);

    if ($raw === false) {
        return ['ok' => false, 'status' => 0, 'latencyMs' => $ms, 'error' => 'cURL: ' . $err];
    }

    $json = json_decode((string)$raw, true);
    if ($status < 200 || $status >= 300) {
        return [
            'ok' => false,
            'status' => $status,
            'latencyMs' => $ms,
            'error' => (string)($json['error']['message'] ?? "HTTP {$status}"),
        ];
    }

    $steps = $json['steps'] ?? [];
    $text = '';
    for ($i = count($steps) - 1; $i >= 0; $i--) {
        if (($steps[$i]['type'] ?? '') === 'model_output') {
            $parts = [];
            foreach (($steps[$i]['content'] ?? []) as $p) {
                if (($p['type'] ?? '') === 'text' && isset($p['text'])) {
                    $parts[] = (string)$p['text'];
                }
            }
            $chunk = implode("\n", $parts);
            $text = $text === '' ? $chunk : $chunk . "\n" . $text;
        } elseif ($text !== '') {
            break;
        }
    }

    return ['ok' => true, 'status' => $status, 'latencyMs' => $ms, 'text' => trim($text)];
}

/**
 * Extract a JSON object from raw model output (strips optional code fences).
 *
 * @return array<string,mixed>|null
 */
function extract_json_object(string $text): ?array
{
    $clean = trim($text);
    $clean = (string)preg_replace('/^```(?:json)?\s*/i', '', $clean);
    $clean = (string)preg_replace('/\s*```$/i', '', $clean);
    $decoded = json_decode($clean, true);
    if (is_array($decoded)) {
        return $decoded;
    }
    $start = strpos($clean, '{');
    $end = strrpos($clean, '}');
    if ($start !== false && $end !== false && $end > $start) {
        $slice = substr($clean, $start, $end - $start + 1);
        $decoded = json_decode($slice, true);
        if (is_array($decoded)) {
            return $decoded;
        }
    }
    return null;
}

/**
 * Fetch a cached AI analysis payload by SHA-256 key (max TTL 24h).
 *
 * @return array<string,mixed>|null
 */
function ai_cache_get(?PDO $pdo, string $cacheKey, int $maxAgeSec = 86400): ?array
{
    $hit = doc_get($pdo, 'aiCache', $cacheKey);
    if (!$hit || empty($hit['payload']) || !is_array($hit['payload'])) {
        return null;
    }
    $ts = strtotime((string)($hit['cachedAt'] ?? ''));
    if ($ts === false || (time() - $ts) > $maxAgeSec) {
        return null;
    }
    return $hit['payload'];
}

/**
 * Store an AI analysis result in the `aiCache` collection for fast repeats.
 *
 * @param array<string,mixed> $payload
 */
function ai_cache_set(?PDO $pdo, string $cacheKey, array $payload, string $ownerId = 'system'): void
{
    doc_set($pdo, 'aiCache', $cacheKey, [
        'cachedAt' => gmdate('c'),
        'payload' => $payload,
    ], $ownerId);
}

/**
 * Sliding-window per-user rate limit guard for AI actions.
 * Returns `true` if allowed, `false` if the user exceeded `$maxPerMin`.
 */
function ai_rate_allow(?PDO $pdo, string $username, int $maxPerMin = 24): bool
{
    $bucketKey = 'rl-' . preg_replace('/[^a-zA-Z0-9_-]/', '', $username);
    $now = time();
    $rec = doc_get($pdo, 'rateLimits', $bucketKey);
    $hits = array_values(array_filter(
        is_array($rec['hits'] ?? null) ? $rec['hits'] : [],
        static fn($t) => is_int($t) && ($now - $t) < 60
    ));
    if (count($hits) >= $maxPerMin) {
        return false;
    }
    $hits[] = $now;
    doc_set($pdo, 'rateLimits', $bucketKey, ['hits' => $hits], $username);
    return true;
}

/**
 * Return the strict language instruction appended to Gemini prompts.
 */
function lang_instruction(string $lang): string
{
    return match ($lang) {
        'hi' => 'Respond strictly in simple, natural Hindi (Devanagari script). Keep filenames/citations in English.',
        'hinglish' => 'Respond strictly in natural Hinglish (conversational Hindi written in Roman English letters mixed with English terms). Keep filenames/citations exact.',
        default => 'Respond clearly in concise, warm English.',
    };
}
