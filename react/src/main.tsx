import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import type { PageContent } from './content/types';
import './styles.css';
import './design-polish.css';
import './forms/native-forms.css';
import { updateOfficeStatus } from './lib/office-status';

const file = window.location.pathname.split('/').pop() || 'index.html';
const slug = file.replace(/\.html$/, '') || 'index';
const root = document.getElementById('root')!;
const pageModules = import.meta.glob<{ default: PageContent }>('./content/page-data/*.json');

async function start() {
  let app;
  if (slug === 'admin') {
    const { Admin } = await import('./components/Admin');
    app = <StrictMode><App slug="admin" adminNode={<Admin />} /></StrictMode>;
  } else {
    const loader = pageModules[`./content/page-data/${slug}.json`] || pageModules['./content/page-data/404.json'];
    const page = (await loader()).default;
    app = <StrictMode><App slug={slug} page={page} /></StrictMode>;
  }
  if (root.hasChildNodes()) hydrateRoot(root, app);
  else createRoot(root).render(app);
}
void start().then(()=>{updateOfficeStatus();setInterval(updateOfficeStatus,60000)});
