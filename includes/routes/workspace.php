<?php
/**
 * Tracy — Authenticated Workspace, AI Analysis & Sharing Route Handlers.
 *
 * Delegates structured `.csv`/`.ics`/`.md` parsing and full GenAI insights
 * generation to `includes/analyzer.php`. Protects AI routes with per-user
 * sliding-window rate limiting.
 */
declare(strict_types=1);

require_once dirname(__DIR__) . '/analyzer.php';

/**
 * Strip `[PRIVATE]...[/PRIVATE]` blocks and `#private` lines server-side.
 *
 * @return array{content:string,lineCount:int,strippedCount:int}
 */
function redact_raw_file_content(string $rawContent): array
{
    $lines = preg_split('/\r?\n/', $rawContent) ?: [];
    $clean = [];
    $stripped = 0;
    $inPriv = false;
    foreach ($lines as $ln) {
        if (stripos($ln, '[PRIVATE]') !== false) $inPriv = true;
        if ($inPriv || stripos($ln, '#private') !== false) {
            $stripped++;
            $clean[] = '[private passage removed]';
            if (stripos($ln, '[/PRIVATE]') !== false) $inPriv = false;
            continue;
        }
        $clean[] = $ln;
    }
    return [
        'content' => implode("\n", $clean),
        'lineCount' => count($clean),
        'strippedCount' => $stripped,
    ];
}

/**
 * Handle `sync.*`, `workspace.*`, `ai.*`, `story.*`, and `file.*` routes.
 *
 * @param array<string,mixed> $body
 * @param array<string,mixed> $ctx
 * @param array<string,mixed>|null $claims
 */
function handle_workspace_route(string $action, array $body, array $ctx, ?array $claims): bool
{
    $pdo = $ctx['pdo'];
    $priv = $ctx['priv'];

    switch ($action) {
        case 'sync.changes':
            require_auth($claims);
            $since = (int)($body['sinceRev'] ?? 0);
            $sync = changes_since($pdo, $since);
            ok(['rev' => $sync['rev'], 'changedCols' => $sync['changedCols'], 'meta' => meta_of($priv, $pdo)]);

        case 'workspace.get':
            require_auth($claims);
            $sync = changes_since($pdo, 0);
            ok(['workspace' => doc_get($pdo, 'workspaces', 'default'), 'meta' => meta_of($priv, $pdo), 'rev' => $sync['rev']]);

        case 'workspace.save':
            $c = require_auth($claims);
            $ws = $body['workspace'] ?? null;
            if (!is_array($ws)) bad('Invalid workspace payload.');
            $rev = doc_set($pdo, 'workspaces', 'default', $ws, (string)$c['sub']);
            ok(['ok' => true, 'rev' => $rev]);

        case 'workspace.reset':
            require_auth($claims);
            $sync = changes_since($pdo, 0);
            ok(['ok' => true, 'rev' => $sync['rev'], 'meta' => meta_of($priv, $pdo)]);

        case 'ai.analyze':
            $c = require_auth($claims);
            $user = (string)$c['sub'];
            if (!ai_rate_allow($pdo, $user, 20)) {
                bad('Too many analysis requests. Please wait a minute.', 429);
            }
            $ws = $body['workspace'] ?? null;
            if (!is_array($ws)) bad('Missing workspace.');
            $force = !empty($body['forceRefresh']);

            $res = run_full_analysis($pdo, $ws, $priv, $user, $force);
            $status = !empty($res['error']) ? 'fallback' : ($res['cached'] ? 'cache-hit' : 'ok');
            audit_log($pdo, 'ai.analyze', $res['engineUsed'], $status, $res['latencyMs'], $res['note']);

            $rev = doc_set($pdo, 'workspaces', 'default', $res['workspace'], $user);
            ok([
                'workspace' => $res['workspace'],
                'meta' => meta_of($priv, $pdo),
                'note' => $res['note'],
                'cached' => $res['cached'],
                'rev' => $rev,
            ]);

        case 'ai.ask':
            $c = require_auth($claims);
            $user = (string)$c['sub'];
            if (!ai_rate_allow($pdo, $user, 30)) {
                bad('Too many Q&A requests. Please wait a minute.', 429);
            }
            $question = trim((string)($body['question'] ?? ''));
            $ws = $body['workspace'] ?? null;
            $lang = (string)($body['lang'] ?? ($priv['appSettings']['defaultLang'] ?? 'en'));
            if (!in_array($lang, ['en', 'hinglish', 'hi'], true)) $lang = 'en';
            if ($question === '' || !is_array($ws)) bad('Missing question or workspace.');

            $local = local_answer($question, $ws, $lang);
            if (!empty($priv['apiKey'])) {
                $parsed = parse_workspace_sources(is_array($ws['sources'] ?? null) ? $ws['sources'] : []);
                $digest = build_structured_digest($parsed, (string)($ws['currency'] ?? '₹'));
                $pbs = [];
                foreach (($ws['insights'] ?? []) as $ins) {
                    if (($ins['pushbackStatus'] ?? 'none') !== 'none') {
                        $pbs[] = "- {$ins['title']}: [{$ins['pushbackStatus']}] " . ($ins['userNote'] ?? $ins['claim'] ?? '');
                    }
                }
                $langRule = lang_instruction($lang);
                $prompt = "Question: {$question}\nLanguage rule: {$langRule}\nUser pushbacks:\n"
                    . (count($pbs) ? implode("\n", $pbs) : 'None')
                    . "\n\n{$digest}\n\nAnswer concisely in 2-4 crisp sentences citing exact filenames and line numbers. Mention thin evidence explicitly.";
                $r = call_gemini((string)$priv['apiKey'], (string)$priv['model'], (string)$priv['apiRevision'], (string)$priv['systemPrompt'] . "\n" . $langRule, $prompt);
                if ($r['ok'] && !empty($r['text'])) {
                    audit_log($pdo, 'ai.ask', (string)$priv['model'], 'ok', (int)$r['latencyMs'], "[{$lang}] " . $question);
                    ok([
                        'message' => [
                            'id' => 'msg-a-' . (int)(microtime(true) * 1000),
                            'role' => 'assistant',
                            'text' => $r['text'],
                            'citations' => $local['citations'],
                            'thinWarning' => $local['thinWarning'],
                            'engine' => "Gemini Live · {$priv['model']} · " . strtoupper($lang),
                            'createdAt' => gmdate('c'),
                        ],
                        'meta' => meta_of($priv, $pdo),
                    ]);
                }
                audit_log($pdo, 'ai.ask', (string)$priv['model'], 'fallback', (int)$r['latencyMs'], (string)($r['error'] ?? ''));
            }

            audit_log($pdo, 'ai.ask', 'local', 'ok', 7, "[{$lang}] " . $question);
            ok([
                'message' => [
                    'id' => 'msg-a-' . (int)(microtime(true) * 1000),
                    'role' => 'assistant',
                    'text' => $local['text'],
                    'citations' => $local['citations'],
                    'thinWarning' => $local['thinWarning'],
                    'engine' => 'Tracy Structured Engine · ' . strtoupper($lang),
                    'createdAt' => gmdate('c'),
                ],
                'meta' => meta_of($priv, $pdo),
            ]);

        case 'ai.translate':
            require_auth($claims);
            $text = trim((string)($body['text'] ?? ''));
            $target = (string)($body['targetLang'] ?? 'hinglish');
            if (!in_array($target, ['en', 'hinglish', 'hi'], true)) $target = 'hinglish';
            if ($text === '') bad('Missing text.');
            if (!empty($priv['apiKey'])) {
                $cacheKey = 'tr-' . substr(hash('sha256', $target . '|' . $text), 0, 28);
                $cached = ai_cache_get($pdo, $cacheKey, 86400);
                if ($cached && !empty($cached['text'])) {
                    ok(['text' => (string)$cached['text'], 'engine' => "Gemini Cached ({$target})"]);
                }
                $rule = lang_instruction($target);
                $r = call_gemini((string)$priv['apiKey'], (string)$priv['model'], (string)$priv['apiRevision'], "You are a realtime translator. {$rule} Output ONLY the translated text preserving markdown bolding and filenames.", $text);
                if ($r['ok'] && !empty($r['text'])) {
                    ai_cache_set($pdo, $cacheKey, ['text' => $r['text']], 'system');
                    ok(['text' => $r['text'], 'engine' => "Gemini Live ({$target})"]);
                }
            }
            ok(['text' => $text, 'engine' => 'original']);

        case 'story.publish':
            $c = require_auth($claims);
            $snap = $body['snapshot'] ?? null;
            if (!is_array($snap)) bad('Missing snapshot.');
            $slug = 'tracy-' . bin2hex(random_bytes(4));
            $snap['slug'] = $slug;
            $publishedAt = gmdate('c');
            doc_set($pdo, 'shares', $slug, ['snapshot' => $snap, 'publishedAt' => $publishedAt], (string)$c['sub']);
            audit_log($pdo, 'story.publish', 'privacy-shield', 'ok', 4, "Published {$slug}");
            ok(['slug' => $slug, 'url' => '/share/' . $slug, 'publishedAt' => $publishedAt, 'strippedCount' => (int)($snap['strippedCount'] ?? 0)]);

        case 'file.shareToggle':
            $c = require_auth($claims);
            $enabled = !empty($body['enabled']);
            $slug = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($body['existingSlug'] ?? ''));
            if ($slug === '') $slug = 'file-' . bin2hex(random_bytes(4));
            $redacted = redact_raw_file_content((string)($body['content'] ?? ''));
            $updatedAt = gmdate('c');
            doc_set($pdo, 'fileShares', $slug, [
                'enabled' => $enabled,
                'slug' => $slug,
                'updatedAt' => $updatedAt,
                'file' => [
                    'name' => (string)($body['name'] ?? 'file.txt'),
                    'kind' => (string)($body['kind'] ?? 'note'),
                    'dateRange' => (string)($body['dateRange'] ?? '2026'),
                    'lineCount' => $redacted['lineCount'],
                    'strippedCount' => $redacted['strippedCount'],
                    'content' => $redacted['content'],
                ],
            ], (string)$c['sub']);
            audit_log($pdo, 'file.shareToggle', $enabled ? 'public-on' : 'public-off', 'ok', 3, "{$slug} · " . (string)($body['name'] ?? ''));
            ok([
                'enabled' => $enabled,
                'slug' => $slug,
                'url' => '/file/' . $slug,
                'strippedCount' => $redacted['strippedCount'],
                'updatedAt' => $updatedAt,
            ]);
    }

    return false;
}
