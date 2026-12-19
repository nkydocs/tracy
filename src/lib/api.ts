import {
  AnalysisMeta,
  AppSettings,
  ChatMessage,
  LangCode,
  RedactedStorySnapshot,
  SourceDocument,
  WorkspaceState,
} from '../types';

/**
 * Collecto Blueprint API Client:
 * Single JSON endpoint `POST /api/` with `{"action": "...", ...params}`
 * Authenticated via HS256 JWT stored in localStorage.
 */

const TOKEN_KEY = 'tracy_jwt';
const USER_KEY = 'tracy_user';

export interface SessionUser {
  id: string;
  username: string;
  name: string;
  role: 'user' | 'admin';
  perms: string[];
}

export function getToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setSession(token: string, user: SessionUser) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {}
}

export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {}
}

export function getStoredUser(): SessionUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

export async function call<T = any>(action: string, params: Record<string, any> = {}): Promise<T> {
  const token = getToken();
  const res = await fetch('/api/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ action, ...params }),
  });

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`Invalid server response (${res.status}): ${text.slice(0, 120)}`);
  }

  if (!res.ok || json?.ok === false) {
    throw new Error(json?.error || `Action "${action}" failed (${res.status})`);
  }

  return (json?.data ?? json) as T;
}

export interface AdminConfigView {
  hasApiKey: boolean;
  apiKeyMasked: string;
  model: string;
  apiRevision: string;
  systemPrompt: string;
  allowPublicDemo: boolean;
  defaultCurrency: string;
  customBlockedTerms: string[];
  appSettings: AppSettings;
  availableModels: Array<{ id: string; label: string; note: string }>;
}

export interface DbStatus {
  connected: boolean;
  storageMode: 'mysql' | 'json';
  database: string;
  host: string;
  error?: string | null;
  rev: number;
  tables: Array<{ name: string; rows: number }>;
}

export interface ApiLogEntry {
  id: string;
  timestamp: string;
  action: string;
  engine: string;
  status: string;
  latencyMs: number;
  note: string;
}

export interface AdminUserItem {
  id: string;
  username: string;
  name: string;
  role: 'user' | 'admin';
  active: boolean;
  lastLoginAt?: string;
}

export const api = {
  // Public
  health: () => call<{ ok: boolean; meta: AnalysisMeta; rev: number }>('public.health'),
  getShare: (slug: string) =>
    call<{ snapshot: RedactedStorySnapshot; publishedAt: string }>('public.shareGet', { slug }),
  publicFeed: () =>
    call<{
      announcements: Array<{
        id: string;
        slug: string;
        title: string;
        subtitle: string;
        year: string;
        slideCount: number;
        strippedCount: number;
        publishedAt: string;
        slides: any[];
        url: string;
      }>;
      files: Array<{
        id: string;
        slug: string;
        name: string;
        kind: string;
        dateRange: string;
        lineCount: number;
        strippedCount: number;
        updatedAt: string;
        url: string;
      }>;
      events: Array<{
        id: string;
        date: string;
        title: string;
        sourceName: string;
        url: string;
      }>;
      meta: AnalysisMeta;
    }>('public.feed'),
  getPublicFile: (slug: string) =>
    call<{
      enabled: boolean;
      updatedAt: string;
      file: {
        name: string;
        kind: string;
        dateRange: string;
        lineCount: number;
        strippedCount: number;
        content: string;
      };
    }>('public.fileGet', { slug }),
  toggleFileShare: (payload: {
    sourceId: string;
    name: string;
    kind: string;
    dateRange: string;
    content: string;
    enabled: boolean;
    existingSlug?: string;
  }) =>
    call<{
      enabled: boolean;
      slug: string;
      url: string;
      strippedCount: number;
      updatedAt: string;
    }>('file.shareToggle', payload),

  // Auth (Collecto JWT)
  login: (username: string, password: string) =>
    call<{ token: string; user: SessionUser }>('auth.login', { username, password }),
  session: () => call<{ user: SessionUser; meta: AnalysisMeta; rev: number }>('auth.session'),

  // Realtime sync (Collecto polling pattern)
  syncChanges: (sinceRev: number) =>
    call<{ rev: number; changedCols: string[]; meta: AnalysisMeta }>('sync.changes', { sinceRev }),

  // Workspace / Reflection (user + admin)
  getWorkspace: () =>
    call<{ workspace: WorkspaceState | null; meta: AnalysisMeta; rev: number }>('workspace.get'),
  saveWorkspace: (workspace: WorkspaceState) =>
    call<{ ok: boolean; rev: number }>('workspace.save', { workspace }),
  resetPack: (packId: 'solo_maya' | 'team_raipur') =>
    call<{ ok: boolean; rev: number; meta: AnalysisMeta }>('workspace.reset', { packId }),
  analyze: (workspace: WorkspaceState) =>
    call<{ workspace: WorkspaceState; meta: AnalysisMeta; note: string; rev: number }>('ai.analyze', {
      workspace,
    }),
  ask: (question: string, workspace: WorkspaceState, lang: LangCode = 'en', viaVoice = false) =>
    call<{ message: ChatMessage; meta: AnalysisMeta }>('ai.ask', { question, workspace, lang, viaVoice }),
  translate: (text: string, targetLang: LangCode) =>
    call<{ text: string; engine: string }>('ai.translate', { text, targetLang }),
  publishShare: (snapshot: RedactedStorySnapshot) =>
    call<{ slug: string; url: string; publishedAt: string; strippedCount: number }>(
      'story.publish',
      { snapshot }
    ),

  // Admin Portal (admin role required via RBAC)
  adminOverview: () =>
    call<{
      config: AdminConfigView;
      db: DbStatus;
      logs: ApiLogEntry[];
      users: AdminUserItem[];
      stats: { shares: number; docs: number; changes: number; apiCalls: number };
    }>('admin.overview'),
  adminSaveConfig: (payload: {
    apiKey?: string;
    clearApiKey?: boolean;
    model?: string;
    apiRevision?: string;
    systemPrompt?: string;
    defaultCurrency?: string;
    customBlockedTerms?: string[];
    appSettings?: Partial<AppSettings>;
  }) => call<{ config: AdminConfigView; db: DbStatus }>('admin.configSave', payload),
  adminTestGemini: (apiKey?: string, model?: string) =>
    call<{ ok: boolean; latencyMs?: number; status?: number; model: string; reply?: string; error?: string }>(
      'admin.testGemini',
      { apiKey: apiKey || '', model: model || '' }
    ),
  adminInitDb: () => call<{ ok: boolean; message: string; db: DbStatus }>('admin.initDb'),
  adminResetDemo: (packId: 'solo_maya' | 'team_raipur') =>
    call<{ ok: boolean; message: string }>('admin.resetDemo', { packId }),
  adminSaveUser: (payload: { id?: string; username: string; name: string; role: 'user' | 'admin'; password?: string; active: boolean }) =>
    call<{ ok: boolean; users: AdminUserItem[] }>('admin.userSave', payload),
};

export function detectSourceKind(filename: string, content: string): SourceDocument['kind'] {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.ics')) return 'calendar';
  if (lower.endsWith('.csv') || lower.endsWith('.tsv')) {
    if (/project|milestone|blocker|sprint/i.test(content.slice(0, 200))) return 'project_log';
    return 'csv';
  }
  if (/retro|sprint|win:|drain:/i.test(lower + ' ' + content.slice(0, 300))) return 'retro';
  if (/journal|diary|reflection/i.test(lower)) return 'journal';
  return 'note';
}
