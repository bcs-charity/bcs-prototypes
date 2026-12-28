export type BlockType = 'hero' | 'richText' | 'journeyCards' | 'crisis' | 'form' | 'media' | 'mediaGrid' | 'resourceGrid' | 'languageGrid';
export type ReviewStatus = 'approved' | 'locked' | 'needs-approval';

export interface ContentBlock {
  id: string;
  type: BlockType;
  html: string;
  locked: boolean;
  lockReason?: string;
  reviewStatus: ReviewStatus;
}

export interface FormField {
  name: string;
  label: string;
  type: string;
  required: boolean;
  autocomplete?: string;
  placeholder?: string;
  rows?: number;
  options?: Array<{ value: string; label: string }>;
  locked: boolean;
}

export interface FormConfig {
  id: string;
  fields: FormField[];
  submitLabel: string;
  mode: 'simulated' | 'native' | 'google-form-embed' | 'google-form-link';
  endpoint: string | null;
  googleFormUrl?: string | null;
  googleFormLabel?: string;
  proofPending?: boolean;
  lockedNotice: string;
  introHtml?: string;
  closingHtml?: string;
}

export interface PageContent {
  slug: string;
  file: string;
  title: string;
  description: string;
  h1: string;
  kind: 'home' | 'standard' | 'form' | 'languages' | 'search';
  status: 'published' | 'draft';
  blocks: ContentBlock[];
  forms: FormConfig[];
  media: Array<{ src: string; alt: string }>;
  updatedAt: string;
  reviewBy: string;
}

export interface NavGroup { label: string; links: Array<[string, string]> }
export interface NavItem { label: string; href: string; emphasis?: boolean; groups?: NavGroup[] }
export interface LanguageContent {
  code: string; nativeName: string; englishName: string;
  status: 'draft-native-unchecked'; portalUrl: string; lockedNotice: string;
}
export interface SiteContent {
  generatedAt: string;
  source: string;
  pages: PageContent[];
  searchIndex: Array<{ slug: string; file: string; title: string; description: string; text: string }>;
  navigation: NavItem[];
  languages: LanguageContent[];
  site: { name: string; phoneDisplay: string; phoneHref: string; email: string; hours: string; address: string; charityNumber: string };
}

export interface AuditEvent {
  id: string;
  at: string;
  actor: string;
  action: 'signed-in' | 'draft-edited' | 'draft-saved' | 'published' | 'undone' | 'restored' | 'approval-requested' | 'exported' | 'reset';
  target: string;
  detail: string;
}

export interface CmsState {
  version: 1;
  draftPages: Record<string, PageContent>;
  publishedPages: Record<string, PageContent>;
  navigationDraft?: NavItem[];
  navigationPublished?: NavItem[];
  languagesDraft?: LanguageContent[];
  languagesPublished?: LanguageContent[];
  formsDraft?: Record<string, FormConfig>;
  formsPublished?: Record<string, FormConfig>;
  mediaLibrary?: Array<{ id: string; name: string; src: string; alt: string; focalX: number; focalY: number; crop: string; addedAt: string }>;
  history: Array<{ at: string; label: string; state: Omit<CmsState, 'history' | 'audit'> }>;
  audit: AuditEvent[];
}
