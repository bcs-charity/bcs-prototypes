/* npm polish bundle: FullCalendar, TipTap, TanStack Table, Uppy,
   Motion, Radix colours. Bundled locally with esbuild — no CDN and
   no third-party data SaaS. Uploads go only to the portal Worker. */
import { Calendar } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import listPlugin from '@fullcalendar/list';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { createTable, getCoreRowModel, getSortedRowModel } from '@tanstack/table-core';
const flexRender=(r,ctx)=>typeof r==='function'?r(ctx):r;
import Uppy from '@uppy/core';
import Dashboard from '@uppy/dashboard';
import XHRUpload from '@uppy/xhr-upload';
import '@uppy/dashboard/css/style.min.css';
import { animate, stagger } from 'motion';

let calendar = null;
function initCalendar(el, sessions) {
  if (!el) return;
  if (calendar) calendar.destroy();
  calendar = new Calendar(el, {
    plugins: [dayGridPlugin, listPlugin],
    initialView: window.innerWidth < 700 ? 'listMonth' : 'dayGridMonth',
    headerToolbar: { left: 'prev,next today', center: 'title', right: 'dayGridMonth,listMonth' },
    height: 'auto',
    events: (sessions || []).map(s => ({
      title: s.title, start: s.starts_at, extendedProps: { venue: s.venue, kind: s.kind },
    })),
    eventDidMount(info) { info.el.title = `${info.event.extendedProps.kind} · ${info.event.extendedProps.venue}`; },
  });
  calendar.render();
}

let editor = null;
function initEditor(el, textarea) {
  if (!el || !textarea || editor) return;
  editor = new Editor({
    element: el,
    extensions: [StarterKit],
    content: '<p></p>',
    editorProps: { attributes: { 'aria-label': 'Board message editor', class: 'tiptap-editor' } },
    onUpdate({ editor }) { textarea.value = editor.getText(); },
  });
  textarea.closest('label')?.classList.add('sr-only');
  textarea.classList.add('sr-only');
  return editor;
}
function clearEditor() { editor?.commands.clearContent(); }

function renderTeamTable(el, team, esc, avatar) {
  if (!el) return;
  const columns = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'role_label', header: 'Role' },
    { accessorKey: 'area', header: 'Area' },
    { accessorKey: 'buddy', header: 'Buddy/mentor' },
    { accessorKey: 'availability', header: 'Usually' },
  ];
  const table = createTable({
    data: team || [], columns,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(),
    state: { sorting: [{ id: 'name', desc: false }] },
    onStateChange() {}, renderFallbackValue: '',
  });
  const head = table.getHeaderGroups()[0].headers
    .map(h => `<th>${esc(flexRender(h.column.columnDef.header, h.getContext()))}</th>`).join('');
  const rows = table.getRowModel().rows.map(row => '<tr>' + row.getVisibleCells().map(cell => {
    const v = flexRender(cell.column.columnDef.cell, cell.getContext());
    return cell.column.id === 'name'
      ? `<td>${avatar(row.original.name, row.original.colour)} ${esc(v)}</td>`
      : `<td>${esc(v)}</td>`;
  }).join('') + '</tr>').join('');
  el.innerHTML = `<div class="table-wrap"><table class="team-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div><p class="feed-meta">TanStack Table · sorted by name · dummy profiles</p>`;
}

let uppy = null;
function initUpload(el, endpoint, getToken, onDone) {
  if (!el || uppy) return;
  uppy = new Uppy({
    restrictions: { maxNumberOfFiles: 3, maxFileSize: 2 * 1024 * 1024,
      allowedFileTypes: ['.txt', '.pdf', '.png', '.jpg', '.jpeg'] },
    autoProceed: false,
  })
    .use(Dashboard, { target: el, inline: true, height: 280, proudlyDisplayPoweredByUppy: false,
      note: 'Dummy files only — no personal or client data. Max 2 MB.' })
    .use(XHRUpload, { endpoint, fieldName: 'file', formData: true,
      headers: () => ({ Authorization: 'Bearer ' + getToken() }) });
  uppy.on('complete', result => { onDone?.(result); });
  return uppy;
}

function animateIn() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  animate('.vol-hero .stat', { opacity: [0, 1], transform: ['translateY(8px)', 'none'] },
    { duration: 0.45, delay: stagger(0.06) });
}

window.BCSPortalLibs = { initCalendar, initEditor, clearEditor, renderTeamTable, initUpload, animateIn };
