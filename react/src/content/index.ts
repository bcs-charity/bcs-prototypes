import raw from './meta.json';
import type { LanguageContent, NavItem, SiteContent } from './types';

export type SiteMeta = Omit<SiteContent, 'pages' | 'searchIndex'> & {
  pages: Array<Omit<SiteContent['pages'][number], 'blocks' | 'forms' | 'media'>>;
  searchIndex: SiteContent['searchIndex'];
  navigation: NavItem[];
  languages: LanguageContent[];
};
export const content = raw as SiteMeta;
