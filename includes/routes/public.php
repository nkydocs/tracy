<?php
/**
 * Tracy — Public (Unauthenticated) Route Handlers.
 *
 * Strictly exposes only explicitly published Stories (`shares`), enabled public
 * Files (`fileShares`), and public dated Events parsed from those enabled files.
 */
declare(strict_types=1);

/**
 * Handle `public.*` API actions. Returns true if handled.
 *
 * @param array<string,mixed> $body
 * @param array<string,mixed> $ctx
 */
function handle_public_route(string $action, array $body, array $ctx): bool
{
    $pdo = $ctx['pdo'];
    $priv = $ctx['priv'];

    switch ($action) {
        case 'public.health':
            $sync = changes_since($pdo, 0);
            ok(['ok' => true, 'meta' => meta_of($priv, $pdo), 'rev' => $sync['rev']]);

        case 'public.shareGet':
            $slug = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($body['slug'] ?? ''));
            $item = $slug ? doc_get($pdo, 'shares', $slug) : null;
            if (!$item) bad('Shared story not found.', 404);
            ok($item);

        case 'public.fileGet':
            $slug = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($body['slug'] ?? ''));
            $item = $slug ? doc_get($pdo, 'fileShares', $slug) : null;
            if (!$item || empty($item['enabled'])) {
                bad('This public file link is disabled or does not exist.', 404);
            }
            ok($item);

        case 'public.feed':
            $announcements = [];
            foreach (doc_list($pdo, 'shares', 30) as $sh) {
                $snap = $sh['snapshot'] ?? null;
                if (!is_array($snap)) continue;
                $slugVal = (string)($snap['slug'] ?? $sh['id'] ?? '');
                $announcements[] = [
                    'id' => $slugVal,
                    'slug' => $slugVal,
                    'title' => (string)($snap['title'] ?? 'Public Year Story'),
                    'subtitle' => (string)($snap['subtitle'] ?? ''),
                    'year' => (string)($snap['year'] ?? '2026'),
                    'slideCount' => count($snap['slides'] ?? []),
                    'strippedCount' => (int)($snap['strippedCount'] ?? 0),
                    'publishedAt' => (string)($sh['publishedAt'] ?? gmdate('c')),
                    'slides' => array_slice($snap['slides'] ?? [], 0, 6),
                    'url' => '/share/' . $slugVal,
                ];
            }
            usort($announcements, static fn($a, $b) => strcmp($b['publishedAt'], $a['publishedAt']));

            $files = [];
            $events = [];
            foreach (doc_list($pdo, 'fileShares', 60) as $fs) {
                if (empty($fs['enabled']) || !is_array($fs['file'] ?? null)) continue;
                $f = $fs['file'];
                $slug = (string)($fs['slug'] ?? $fs['id'] ?? '');
                $files[] = [
                    'id' => $slug,
                    'slug' => $slug,
                    'name' => (string)($f['name'] ?? 'file'),
                    'kind' => (string)($f['kind'] ?? 'note'),
                    'dateRange' => (string)($f['dateRange'] ?? '2026'),
                    'lineCount' => (int)($f['lineCount'] ?? 0),
                    'strippedCount' => (int)($f['strippedCount'] ?? 0),
                    'updatedAt' => (string)($fs['updatedAt'] ?? gmdate('c')),
                    'url' => '/file/' . $slug,
                ];
                $content = (string)($f['content'] ?? '');
                $lines = preg_split('/\r?\n/', $content) ?: [];
                foreach ($lines as $idx => $ln) {
                    if (str_contains($ln, '[private passage removed]')) continue;
                    if (preg_match('/^SUMMARY:(.+)$/i', trim($ln), $sm)) {
                        $dt = '';
                        if ($idx > 0 && preg_match('/DTSTART[^:]*:(\d{4})(\d{2})(\d{2})/i', $lines[$idx - 1], $dm)) {
                            $dt = "{$dm[1]}-{$dm[2]}-{$dm[3]}";
                        }
                        $events[] = [
                            'id' => "ev-{$slug}-{$idx}",
                            'date' => $dt ?: (string)($f['dateRange'] ?? '2026'),
                            'title' => trim($sm[1]),
                            'sourceName' => (string)($f['name'] ?? 'calendar'),
                            'url' => '/file/' . $slug,
                        ];
                    } elseif (preg_match('/^(20\d{2}-\d{2}-\d{2})[,:\s]+(.{6,110})/', trim($ln), $em)) {
                        $events[] = [
                            'id' => "ev-{$slug}-{$idx}",
                            'date' => $em[1],
                            'title' => trim($em[2]),
                            'sourceName' => (string)($f['name'] ?? 'log'),
                            'url' => '/file/' . $slug,
                        ];
                    }
                }
            }
            usort($events, static fn($a, $b) => strcmp($b['date'], $a['date']));

            ok([
                'announcements' => $announcements,
                'files' => $files,
                'events' => array_slice($events, 0, 24),
                'meta' => meta_of($priv, $pdo),
            ]);
    }

    return false;
}
