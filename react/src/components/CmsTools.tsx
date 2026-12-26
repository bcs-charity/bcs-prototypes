import { useEffect, useState } from 'react';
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
    editorProps: { attributes: { class: 'rich-editor-surface', 'aria-label': 'Section text editor' } },
  });
  useEffect(() => {
    if (editor && html !== editor.getHTML() && !editor.isFocused) editor.commands.setContent(html, { emitUpdate: false });
  }, [editor, html]);
  if (!editor) return <p>Loading editor…</p>;
  const addLink = () => {
    const href = window.prompt('Link address', 'https://');
    if (href) editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
  };
  return (
    <div className="rich-editor">
      <div className="rich-toolbar" role="toolbar" aria-label="Text formatting">
        <button type="button" aria-label="Bold" aria-pressed={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={19} /></button>
        <button type="button" aria-label="Italic" aria-pressed={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={19} /></button>
        <button type="button" aria-label="Heading" aria-pressed={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={19} /></button>
        <button type="button" aria-label="Bullet list" onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={19} /></button>
        <button type="button" aria-label="Numbered list" onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={19} /></button>
        <button type="button" aria-label="Add link" onClick={addLink}><Link2 size={19} /></button>
        <button type="button" aria-label="Undo text change" onClick={() => editor.chain().focus().undo().run()}><Undo2 size={19} /></button>
        <button type="button" aria-label="Redo text change" onClick={() => editor.chain().focus().redo().run()}><Redo2 size={19} /></button>
      </div>
      <EditorContent editor={editor} />
      <details><summary>Advanced HTML</summary><textarea rows={6} value={html} onChange={(event) => onChange(event.target.value)} /></details>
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
            <Dialog.Title>Publish preview?</Dialog.Title>
            <Dialog.Close asChild><button type="button" aria-label="Close"><X size={22} /></button></Dialog.Close>
          </div>
          <Dialog.Description id="publish-dialog-description">
            This updates only this browser’s prototype preview. It does not change the live website or preserved twin. You can undo afterwards.
          </Dialog.Description>
          {diff.length ? <ul>{diff.map((item) => <li key={item}>{item}</li>)}</ul> : <p>No unpublished changes on this page.</p>}
          <div className="admin-actions">
            <Dialog.Close asChild><button type="button">Keep editing</button></Dialog.Close>
            <button className="primary-action" type="button" disabled={!diff.length} onClick={() => { onConfirm(); onOpenChange(false); }}>Publish preview</button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

