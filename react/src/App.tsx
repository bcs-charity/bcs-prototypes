import type { ReactNode } from 'react';
import type { PageContent } from './content/types';
import { CookieNotice, Footer, Header } from './components/Chrome';
import { PageView } from './components/Page';

export default function App({ slug, page, adminNode }: { slug: string; page?: PageContent; adminNode?: ReactNode }) {
  if (slug === 'admin') return <><a className="skip-link" href="#main">Skip to CMS</a>{adminNode}</>;
  if (!page) return <main id="main" className="search-experience"><h1>Page not found</h1><p><a href="index.html">Return home</a></p></main>;
  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <Header slug={page.slug} />
      <PageView sourcePage={page} />
      <Footer />
      <CookieNotice />
    </>
  );
}
