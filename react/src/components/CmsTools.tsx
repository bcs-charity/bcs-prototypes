import { useEffect, useMemo, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Cropper, { type Area } from 'react-easy-crop';
import * as Dialog from '@radix-ui/react-dialog';
import { Bold, Heading2, Italic, Link2, List, ListOrdered, Redo2, Undo2, X } from 'lucide-react';

export function RichTextEditor({ html, onChange }: { html: string; onChange: (html: string) => void }) {
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] } })],
    content: html,
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
    immediatelyRender: true,
    editorProps: { attributes: { class: 'rich-editor-surface', 'aria-label': 'Section text editor' } },
  });
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => setTimedOut(true), 1500); return () => window.clearTimeout(t); }, []);
  useEffect(() => {
    if (editor && html !== editor.getHTML() && !editor.isFocused) editor.commands.setContent(html, { emitUpdate: false });
  }, [editor, html]);
  if (!editor) return timedOut ? (
    <div className="structured-editor">
      <p className="cms-help">The formatting editor did not start, so here is a plain text box instead. Your words still save to the draft.</p>
      <textarea aria-label="Section text editor" rows={8} defaultValue={html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()} onBlur={(event) => onChange(`<p>${event.target.value.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`)} />
    </div>
  ) : <p role="status">Opening editor…</p>;
  const addLink = () => {
    const href = window.prompt('Link address', 'https://');
    if (href) editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
  };
  return (
    <div className="rich-editor">
      <div className="rich-toolbar" role="toolbar" aria-label="Text formatting">
        <button type="button" aria-label="Bold" title="Bold" aria-pressed={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={18} /></button>
        <button type="button" aria-label="Italic" title="Italic" aria-pressed={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={18} /></button>
        <button type="button" aria-label="Heading" title="Heading" aria-pressed={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={18} /></button>
        <button type="button" aria-label="Bullet list" title="Bullet list" onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={18} /></button>
        <button type="button" aria-label="Numbered list" title="Numbered list" onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={18} /></button>
        <button type="button" aria-label="Add link" title="Add link" onClick={addLink}><Link2 size={18} /></button>
        <button type="button" aria-label="Undo text change" title="Undo" onClick={() => editor.chain().focus().undo().run()}><Undo2 size={18} /></button>
        <button type="button" aria-label="Redo text change" title="Redo" onClick={() => editor.chain().focus().redo().run()}><Redo2 size={18} /></button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}

type Field =
  | { key: string; label: string; kind: 'rich'; index: number; value: string }
  | { key: string; label: string; kind: 'card-title' | 'card-text' | 'card-href'; index: number; value: string }
  | { key: string; label: string; kind: 'link-label' | 'link-href'; index: number; value: string }
  | { key: string; label: string; kind: 'image-alt'; index: number; value: string; src: string };

const EDITABLE = 'h1,h2,h3,h4,p,li,blockquote,figcaption';
const LINK_BUTTONS = 'a.btn,a.pbtn,a.pill-link,a[hreflang]';

function parseHtml(html: string) {
  return new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
}
function editableElements(doc: Document) {
  return [...doc.querySelectorAll(EDITABLE)].filter((el) => {
    if (!el.textContent?.trim()) return false;
    if (el.closest('svg,script,style')) return false;
    if (el.tagName === 'P' && el.closest('li')) return false;
    if (el.tagName === 'P' && el.querySelector('a[hreflang]')) return false;
    if (el.tagName === 'P') {
      const links = [...el.querySelectorAll('a')];
      const textWithoutLinks = [...el.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent || '').join('').trim();
      if (links.length && !textWithoutLinks && links.every((a) => a.matches('.btn,.pbtn,.pill-link'))) return false;
    }
    return true;
  });
}
function fieldLabel(el: Element) {
  if (/^H[1-4]$/.test(el.tagName)) return 'Heading';
  if (el.tagName === 'LI') return 'List item';
  if (el.tagName === 'BLOCKQUOTE') return 'Quote';
  if (el.tagName === 'FIGCAPTION') return 'Photo caption';
  if (el.classList.contains('panel-title')) return 'Panel heading';
  if (el.classList.contains('stat-title')) return 'Fact heading';
  return 'Paragraph';
}
function sanitiseInline(html: string) {
  const doc = parseHtml(html);
  doc.querySelectorAll('script,style,iframe,object,embed,form,input,button,select,textarea,img,svg,video,audio').forEach((el) => el.remove());
  [...doc.body.querySelectorAll('*')].forEach((el) => {
    if (!['STRONG', 'B', 'EM', 'I', 'A', 'BR', 'SPAN'].includes(el.tagName)) {
      el.replaceWith(...el.childNodes);
      return;
    }
    [...el.attributes].forEach((attr) => {
      if (!(el.tagName === 'A' && attr.name === 'href')) el.removeAttribute(attr.name);
    });
    if (el.tagName === 'A') {
      const href = el.getAttribute('href') || '';
      if (/^\s*(javascript|data|vbscript):/i.test(href)) el.removeAttribute('href');
    }
  });
  return doc.body.innerHTML.trim();
}
function fieldsFor(html: string): Field[] {
  if (typeof DOMParser === 'undefined') return [];
  const doc = parseHtml(html);
  const fields: Field[] = [];
  editableElements(doc).forEach((el, index) => fields.push({ key: `rich-${index}`, label: fieldLabel(el), kind: 'rich', index, value: el.innerHTML.trim() }));
  [...doc.querySelectorAll('a.card')].forEach((card, index) => {
    const title = card.querySelector('strong')?.textContent?.trim() || `Card ${index + 1}`;
    const description = [...card.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent || '').join(' ').replace(/\s+/g, ' ').trim();
    fields.push({ key: `card-title-${index}`, label: `Card title — ${title}`, kind: 'card-title', index, value: title });
    fields.push({ key: `card-text-${index}`, label: `Card text — ${title}`, kind: 'card-text', index, value: description });
    fields.push({ key: `card-href-${index}`, label: `Card link — ${title}`, kind: 'card-href', index, value: card.getAttribute('href') || '' });
  });
  [...doc.querySelectorAll(LINK_BUTTONS)].filter((a) => !a.classList.contains('card')).forEach((a, index) => {
    const label = a.textContent?.trim() || `Link ${index + 1}`;
    fields.push({ key: `link-label-${index}`, label: a.hasAttribute('hreflang') ? `Language name — ${label}` : `Button words — ${label}`, kind: 'link-label', index, value: label });
    fields.push({ key: `link-href-${index}`, label: a.hasAttribute('hreflang') ? `Language link — ${label}` : `Button link — ${label}`, kind: 'link-href', index, value: a.getAttribute('href') || '' });
  });
  [...doc.querySelectorAll('img')].forEach((img, index) => fields.push({
    key: `image-alt-${index}`, label: `Photo description ${index + 1}`, kind: 'image-alt', index,
    value: img.getAttribute('alt') || '', src: img.getAttribute('src') || '',
  }));
  return fields;
}

export function StructuredSectionEditor({ html, onChange }: { html: string; onChange: (html: string) => void }) {
  const fields = useMemo(() => fieldsFor(html), [html]);
  const [savedKey, setSavedKey] = useState('');
  const commit = (field: Field, value: string) => {
    const doc = parseHtml(html);
    if (field.kind === 'rich') {
      const el = editableElements(doc)[field.index];
      if (!el) return;
      el.innerHTML = sanitiseInline(value);
    } else if (field.kind.startsWith('card-')) {
      const card = doc.querySelectorAll('a.card')[field.index];
      if (!card) return;
      if (field.kind === 'card-title') {
        let strong = card.querySelector('strong');
        if (!strong) { strong = doc.createElement('strong'); card.prepend(strong); }
        strong.textContent = value;
      } else if (field.kind === 'card-text') {
        [...card.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).forEach((node) => node.remove());
        card.append(doc.createTextNode(` ${value}`));
      } else card.setAttribute('href', value);
    } else if (field.kind.startsWith('link-')) {
      const link = [...doc.querySelectorAll(LINK_BUTTONS)].filter((a) => !a.classList.contains('card'))[field.index];
      if (!link) return;
      if (field.kind === 'link-label') link.textContent = value;
      else link.setAttribute('href', value);
    } else {
      const img = doc.querySelectorAll('img')[field.index];
      if (!img) return;
      img.setAttribute('alt', value);
    }
    const next = doc.body.innerHTML;
    if (next !== html) onChange(next);
    setSavedKey(field.key);
    window.setTimeout(() => setSavedKey((current) => current === field.key ? '' : current), 1600);
  };
  if (!fields.length) return <p className="cms-help">This section has no words that can be edited safely here. Use “More actions” only if you need the underlying page code.</p>;
  return (
    <div className="structured-editor">
      <p className="cms-help">Tap the words you want to change. Layout, photos and links stay in place. Changes save to the draft when you leave each box.</p>
      {fields.map((field) => (
        <div className="structured-field" key={field.key}>
          <span className="structured-label">{field.label}{savedKey === field.key ? <em> Saved to draft</em> : null}</span>
          {field.kind === 'rich' ? (
            <div
              className="structured-rich"
              role="textbox"
              aria-label={field.label}
              aria-multiline="true"
              contentEditable
              suppressContentEditableWarning
              dangerouslySetInnerHTML={{ __html: field.value }}
              onBlur={(event) => commit(field, event.currentTarget.innerHTML)}
            />
          ) : field.kind === 'image-alt' ? (
            <>
              {field.src && <img className="structured-thumb" src={field.src} alt="" loading="lazy" />}
              <textarea aria-label={field.label} rows={3} defaultValue={field.value} onBlur={(event) => commit(field, event.target.value)} />
              <span className="cms-help">Describe the photo for someone who cannot see it.</span>
            </>
          ) : field.kind === 'card-text' ? (
            <textarea aria-label={field.label} rows={3} defaultValue={field.value} onBlur={(event) => commit(field, event.target.value)} />
          ) : (
            <input aria-label={field.label} defaultValue={field.value} onBlur={(event) => commit(field, event.target.value)} />
          )}
        </div>
      ))}
    </div>
  );
}

export function MediaCropper({ src, crop, focalX, focalY, onChange }: {
  src: string; crop: string; focalX: number; focalY: number;
  onChange: (next: { focalX: number; focalY: number }) => void;
}) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [width, height] = crop.split(':').map(Number);
  const aspect = width && height ? width / height : 4 / 3;
  const complete = (_area: Area, pixels: Area) => {
    onChange({
      focalX: Math.min(100, Math.max(0, Math.round(pixels.x + pixels.width / 2))),
      focalY: Math.min(100, Math.max(0, Math.round(pixels.y + pixels.height / 2))),
    });
  };
  return (
    <div>
      <div className="easy-crop-frame">
        <Cropper image={src} crop={position} zoom={zoom} aspect={aspect} onCropChange={setPosition} onZoomChange={setZoom} onCropComplete={complete} />
      </div>
      <label>Zoom<input type="range" min="1" max="3" step="0.1" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label>
      <p className="fine">Focus point saved at {focalX}% across, {focalY}% down.</p>
    </div>
  );
}

export function PublishDialog({ open, diff, onOpenChange, onConfirm }: {
  open: boolean; diff: string[]; onOpenChange: (open: boolean) => void; onConfirm: () => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content" aria-describedby="publish-dialog-description">
          <div className="dialog-head">
            <Dialog.Title>Publish these changes?</Dialog.Title>
            <Dialog.Close asChild><button type="button" aria-label="Close"><X size={22} /></button></Dialog.Close>
          </div>
          <Dialog.Description id="publish-dialog-description">
            Publishing updates the improved twin from the CMS server. It does not change the live 123 Reg website or the preserved twin. You can restore an earlier version from History afterwards.
          </Dialog.Description>
          {diff.length ? <ul>{diff.map((item) => <li key={item}>{item}</li>)}</ul> : <p>No unpublished changes on this page.</p>}
          <div className="admin-actions">
            <Dialog.Close asChild><button type="button">Keep editing</button></Dialog.Close>
            <button className="primary-action" type="button" disabled={!diff.length} onClick={() => { onConfirm(); onOpenChange(false); }}>Publish</button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
