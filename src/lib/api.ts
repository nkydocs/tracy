import {
  AnalysisMeta,
  ChatMessage,
  RedactedStorySnapshot,
  SourceDocument,
  WorkspaceState,
} from '../types';

const API_BASE = '/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`Invalid JSON from ${path}: ${text.slice(0, 120)}`);
  }
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  health: () => request<{ ok: boolean; meta: AnalysisMeta }>('/health'),

  getWorkspace: () => request<{ workspace: WorkspaceState; meta: AnalysisMeta }>('/workspace'),

  saveWorkspace: (workspace: WorkspaceState) =>
    request<{ ok: boolean; workspace: WorkspaceState }>('/workspace', {
      method: 'PUT',
      body: JSON.stringify({ workspace }),
    }),

  loadPack: (packId: 'solo_maya' | 'team_raipur') =>
    request<{ workspace: WorkspaceState; meta: AnalysisMeta }>('/workspace/pack', {
      method: 'POST',
      body: JSON.stringify({ packId }),
    }),

  analyze: (workspace: WorkspaceState) =>
    request<{ workspace: WorkspaceState; meta: AnalysisMeta; note?: string }>('/analyze', {
      method: 'POST',
      body: JSON.stringify({ workspace }),
    }),

  ask: (question: string, workspace: WorkspaceState) =>
    request<{ message: ChatMessage; meta: AnalysisMeta }>('/ask', {
      method: 'POST',
      body: JSON.stringify({ question, workspace }),
    }),

  publishShare: (snapshot: RedactedStorySnapshot) =>
    request<{ slug: string; url: string; publishedAt: string; strippedCount: number }>('/share', {
      method: 'POST',
      body: JSON.stringify({ snapshot }),
    }),

  getShare: (slug: string) =>
    request<{ snapshot: RedactedStorySnapshot; publishedAt: string }>(`/share/${encodeURIComponent(slug)}`),

  // Admin panel API
  adminStatus: () =>
    request<{
      authenticated: boolean;
      needsSetup: boolean;
      config?: AdminConfigView;
      db?: DbStatus;
      logs?: ApiLogEntry[];
    }>('/admin/status'),

  adminLogin: (password: string, isSetup = false) =>
    request<{ ok: boolean; authenticated: boolean; config: AdminConfigView; db: DbStatus }>('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password, isSetup }),
    }),

  adminLogout: () => request<{ ok: boolean }>('/admin/logout', { method: 'POST' }),

  adminSaveConfig: (payload: Partial<AdminConfigSave>) =>
    request<{ ok: boolean; config: AdminConfigView; db: DbStatus }>('/admin/config', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminTestGemini: (apiKey?: string, model?: string) =>
    request<{ ok: boolean; latencyMs: number; status: number; model: string; reply?: string; error?: string }>(
      '/admin/test-gemini',
      {
        method: 'POST',
        body: JSON.stringify({ apiKey: apiKey || '', model: model || '' }),
      }
    ),

  adminInitDb: () => request<{ ok: boolean; message: string; db: DbStatus }>('/admin/init-db', { method: 'POST' }),

  adminResetDemo: (packId: 'solo_maya' | 'team_raipur' = 'solo_maya') =>
    request<{ ok: boolean; message: string }>('/admin/reset-demo', {
      method: 'POST',
      body: JSON.stringify({ packId }),
    }),

  adminChangePassword: (currentPassword: string, newPassword: string) =>
    request<{ ok: boolean; message: string }>('/admin/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};

export interface AdminConfigView {
  hasApiKey: boolean;
  apiKeyMasked: string;
  model: string;
  apiRevision: string;
  systemPrompt: string;
  allowPublicDemo: boolean;
  defaultCurrency: string;
  customBlockedTerms: string[];
  availableModels: Array<{ id: string; label: string; note: string }>;
}

export interface AdminConfigSave {
  apiKey: string;
  clearApiKey: boolean;
  model: string;
  apiRevision: string;
  systemPrompt: string;
  allowPublicDemo: boolean;
  defaultCurrency: string;
  customBlockedTerms: string[];
}

export interface DbStatus {
  connected: boolean;
  storageMode: 'mysql' | 'json';
  database: string;
  host: string;
  error?: string;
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
