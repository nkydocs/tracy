export type SourceKind = 'journal' | 'calendar' | 'csv' | 'project_log' | 'retro' | 'note';

export interface SourceDocument {
  id: string;
  name: string;
  kind: SourceKind;
  content: string;
  lineCount: number;
  dateRange: string;
  isPrivate: boolean;
  privateLineCount: number;
  tags: string[];
  uploadedAt: string;
  summary?: string;
  publicShare?: {
    enabled: boolean;
    slug: string;
    url: string;
    strippedCount: number;
    updatedAt: string;
  } | null;
}

export type InsightCategory = 'pattern' | 'turning_point' | 'blind_spot';
export type EvidenceStrength = 'strong' | 'moderate' | 'thin';
export type PushbackStatus = 'none' | 'confirmed' | 'disputed' | 'reshaped';

export interface Citation {
  id: string;
  sourceId: string;
  sourceName: string;
  lineStart: number;
  lineEnd: number;
  date: string;
  quote: string;
  isPrivate?: boolean;
}

export interface Insight {
  id: string;
  category: InsightCategory;
  title: string;
  claim: string;
  honestNote: string;
  month?: string;
  strength: EvidenceStrength;
  confidence: number; // 0..100
  citations: Citation[];
  pushbackStatus: PushbackStatus;
  userNote?: string;
  originalClaim?: string;
  updatedAt?: string;
}

export interface MonthlyMetric {
  month: string; // 'Jan' .. 'Dec'
  monthIndex: number; // 1..12
  energy: number; // 0..100
  load: number; // 0..100
  spend: number; // in INR or USD display units
  meetings: number;
  shipped: number;
  sourceCount: number;
  thinEvidence: boolean;
  highlight?: string;
}

export interface ThinEvidenceFlag {
  id: string;
  area: string;
  reason: string;
  missingMonths: string[];
  suggestedUpload: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: Citation[];
  thinWarning?: string;
  engine?: string;
  createdAt: string;
  pushbackOf?: string;
  reshaped?: boolean;
}

export interface PlanItem {
  id: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  title: string;
  rationale: string;
  metric: string;
  type: 'keep' | 'stop' | 'experiment' | 'guardrail';
  feasibility: number; // 0..100
  status: 'planned' | 'active' | 'done';
  linkedInsightIds: string[];
  citationIds: string[];
}

export interface RedactedItem {
  id: string;
  sourceId: string;
  sourceName: string;
  lineStart: number;
  reason: string;
  previewMasked: string;
  rawText?: string;
}

export interface StorySlide {
  id: string;
  kicker: string;
  headline: string;
  body: string;
  stat?: string;
  statLabel?: string;
  accent: 'terra' | 'pattern' | 'turn' | 'blind' | 'ink';
  citations: Citation[];
  honestCaveat?: string;
}

export interface PrivacyRules {
  stripPrivateTags: boolean;
  stripWholePrivateDocs: boolean;
  stripEmails: boolean;
  stripPhones: boolean;
  stripAmounts: boolean;
  customTerms: string[];
}

export interface RedactedStorySnapshot {
  slug?: string;
  title: string;
  subtitle: string;
  year: string;
  personaName: string;
  currency: string;
  generatedAt: string;
  engine: string;
  slides: StorySlide[];
  strippedCount: number;
  strippedItems: RedactedItem[];
  stats: {
    sourcesUsed: number;
    sourcesExcluded: number;
    citationsCount: number;
    thinAreasCount: number;
    pushbacksCount: number;
  };
}

export interface WorkspaceState {
  id: string;
  packId: 'solo_maya' | 'team_raipur' | 'custom';
  personaName: string;
  personaRole: string;
  year: string;
  currency: string;
  engine: 'gemini' | 'local';
  engineLabel: string;
  lastAnalyzedAt: string;
  headlineSummary: string;
  honestCaveat: string;
  sources: SourceDocument[];
  insights: Insight[];
  monthly: MonthlyMetric[];
  thinFlags: ThinEvidenceFlag[];
  messages: ChatMessage[];
  plan: PlanItem[];
  privacyRules: PrivacyRules;
  publishedShare?: {
    slug: string;
    url: string;
    publishedAt: string;
    strippedCount: number;
  } | null;
}

export type LangCode = 'en' | 'hinglish' | 'hi';

export interface AppSettings {
  appName: string;
  tagline: string;
  version: string;
  defaultLang: LangCode;
  enableVoice: boolean;
  autoSendVoice: boolean;
  enableTts: boolean;
  realtimeTranslate: boolean;
  showLangSwitcher: boolean;
  showEngineBadge: boolean;
  showThemeToggle: boolean;
  showAdminButton: boolean;
  showQuickFab: boolean;
  showBottomBadges: boolean;
  showInstallPrompt: boolean;
  showStoryFileShare: boolean;
  speechLocale: string; // 'en-IN' | 'hi-IN' | 'en-US'
  currency: string;
}

export interface AnalysisMeta {
  engine: 'gemini' | 'local';
  model: string;
  geminiConfigured: boolean;
  dbConnected: boolean;
  storageMode: 'mysql' | 'json';
  settings?: AppSettings;
}

export type TabKey = 'vault' | 'reflect' | 'ask' | 'plan' | 'story';

export type DrawerMode =
  | { type: 'closed' }
  | { type: 'citation'; citation: Citation; source?: SourceDocument }
  | { type: 'pushback'; insight: Insight }
  | { type: 'upload' }
  | { type: 'source'; source: SourceDocument }
  | { type: 'privacy'; snapshot: RedactedStorySnapshot }
  | { type: 'plan_item'; item?: PlanItem; defaultQuarter?: 'Q1' | 'Q2' | 'Q3' | 'Q4' }
  | { type: 'voice'; autoStart?: boolean }
  | { type: 'language' }
  | { type: 'more' }
  | { type: 'quick_actions' };
