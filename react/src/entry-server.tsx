import { renderToString } from 'react-dom/server';
import App from './App';
import rawContent from './content/pages.json';
import type { PageContent, SiteContent } from './content/types';
import { Admin } from './components/Admin';
import { PageView } from './components/Page';

export { balanceHtmlFragment } from './components/Page';

export { normalizeFormConfig, normalizePublishedPage } from './lib/public-page';
export * from './lib/native-forms';

const content = rawContent as SiteContent;
export function render(slug: string) {
  if (slug === 'admin') return renderToString(<App slug="admin" adminNode={<Admin />} />);
  const page = content.pages.find((item) => item.slug === slug) || content.pages.find((item) => item.slug === '404');
  return renderToString(<App slug={slug} page={page} />);
}

/** Render an arbitrary (e.g. CMS-published) page; used by render tests. */
export function renderPage(page: PageContent) {
  return renderToString(<PageView sourcePage={page} previewPage={page} />);
}
