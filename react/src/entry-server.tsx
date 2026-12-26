import { renderToString } from 'react-dom/server';
import App from './App';
import rawContent from './content/pages.json';
import type { SiteContent } from './content/types';
import { Admin } from './components/Admin';

const content = rawContent as SiteContent;
export function render(slug: string) {
  if (slug === 'admin') return renderToString(<App slug="admin" adminNode={<Admin />} />);
  const page = content.pages.find((item) => item.slug === slug) || content.pages.find((item) => item.slug === '404');
  return renderToString(<App slug={slug} page={page} />);
}
