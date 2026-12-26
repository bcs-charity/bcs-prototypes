# Package choices — BCS React prototype/CMS

Checked 26 Dec 2026 against npm metadata. Principle: lean, proven, permissive licence, no hosted-service lock-in, CMS-only code must not burden public pages.

## Chosen and implemented

| Package | Version checked | Licence | Use | Why |
|---|---:|---|---|---|
| Tiptap React + StarterKit | 3.35.3 | MIT | Rich-text section editor in CMS, lazy-loaded | Proven ProseMirror editor, HTML in/out fits typed blocks, Dave sees words not HTML. Advanced HTML remains available. CMS tools chunk ~156KB gzip, not public. |
| dnd-kit core/sortable/utilities | 6.3.1 / 10.0.0 | MIT | Drag reorder blocks | Keyboard/touch/pointer support, better than native HTML drag for Dave. Buttons remain as non-drag alternative. |
| react-easy-crop | 6.3.0 | MIT | Media crop/focal point | Small, focused, touch-friendly. Replaces focal sliders with direct manipulation. Lazy CMS chunk. |
| Radix Dialog | 1.3.7 | MIT | Publish confirmation | Accessible focus trap/Escape/aria without styling lock-in. Only the primitive needed, not whole Radix Themes. |
| Lucide React | 1.96.0 | ISC | CMS icons | Tree-shaken individual icons, consistent modern UI, no icon font. |
| Zod | 4.6.7 | MIT | CMS publish validation | Runtime schema checks before publish; future import/API validation. Kept in CMS path. |

## Rejected or deferred

| Package | Version checked | Licence | Decision |
|---|---:|---|---|
| Puck `@puckeditor/core` | 0.24.3 | MIT | **Reject for now.** Powerful visual editor, but ~3MB unpacked and a large dependency tree including Tiptap, dnd-kit, Zustand, happy-dom and CLI. It would replace our typed block model with Puck's model and make Dave's simple editor more complex. Revisit only if freeform page composition becomes a real requirement. |
| react-dropzone | 20.2.3 | MIT | **Defer.** Proven, but native drag/drop + file input already covers desktop drop and phone choose/take photo with less code. Add if multi-file queue, rejection reasons or paste upload are needed. |
| React Hook Form | 7.94.0 | MIT | **Defer.** Excellent for complex forms, but public forms are schema-driven simulated forms with custom error summary/focus. Add with Zod resolver if charity form config grows conditional logic. |
| Motion | 15.0.3 | MIT | **Reject.** CSS transitions and reduced-motion handling are enough for a bereavement site; animation library would add weight and temptation to over-animate. |
| i18next + react-i18next | 27.2.17 / 18.0.5 | MIT | **Defer.** Languages are currently a separate draft portal with locked notices. Add when portal strings are integrated into React content model, not before native checking/trustee decision. |
| vite-imagetools | 12.0.2 | MIT | **Defer.** Build-time Sharp pipeline is right once images are local/charity-owned. Current prototype references twin-hosted images, so it cannot optimise the real assets yet. |
| Playwright | 1.66.1 | Apache-2.0 | **Dev-only future gate.** Right tool for phone/desktop journeys, but browser binaries are heavy and parent browser retest is already owed. Add in CI, never runtime. |
| @axe-core/playwright | 4.14.1 | MPL-2.0 | **Dev-only future gate.** Pair with Playwright for accessibility regression checks. MPL is fine for test tooling; do not bundle into site. |

## Bundle consequence

Public main JS remains ~82.5KB gzip. CMS Admin chunk is lazy (~143KB gzip) and editor/crop/dialog tools are a further lazy chunk (~156KB gzip) loaded only in the gated CMS. Search index is lazy (~21KB gzip). This keeps editor power away from bereaved visitors.

## CMS UX overhaul benchmark — 26 Dec 2026 evening

Jon's verdict on the first server CMS was that it was a big scary list, pages could not be viewed and edited directly, and the rich-text editor overlapped embedded journey cards. The custom CMS was therefore rebuilt phone-first around the actual Dave task: choose page, see page preview, tap a section, edit plain-English fields in a focused sheet, publish or restore from History. Move/Delete/Advanced code are hidden under More actions. Complex HTML sections no longer go through Tiptap; structured fields preserve cards, links, photos and layout. Tiptap remains only for genuinely simple text sections, with a compact one-row toolbar.

Benchmark against replacing it with an npm visual editor, checked against npm metadata on 26 Dec 2026:

| Option | Version / unpacked size | Fit for Dave phone tap-to-edit + typed blocks + D1/R2 + locks |
|---|---|---|
| Custom CMS (current) | Admin ~132KB gzip lazy; editor tools ~157KB gzip lazy; public main ~84KB gzip | Best fit now. Exact preview, plain names, structured fields, server draft/publish/history/rollback/media and server-enforced locks already integrated. Maintenance is ours, but surface is narrow and regression-tested. |
| Puck `@puckeditor/core` | 0.24.3 / ~2.97MB unpacked, MIT | Strong visual component editor, but requires converting 165 legacy HTML blocks to Puck component props, custom D1/R2/lock adapters, and a panel/drag-heavy phone UI. Large dependency tree includes Tiptap, dnd-kit, Zustand, happy-dom and CLI. Revisit only if content becomes true components and freeform composition is required. |
| Craft.js `@craftjs/core` | 0.2.12 / ~0.48MB unpacked, MIT | Light drag-and-drop framework, not a finished CMS. We would still build fields, preview, locks, media, history and phone UX. Last npm modification Feb 2025; maintenance risk. |
| GrapesJS | 0.23.9 / ~12.46MB unpacked, BSD-3-Clause | HTML/style builder. Powerful but exposes builder concepts Dave should not need, Backbone/CodeMirror heritage, high HTML/security surface, poor fit for locked safeguarding. |
| TinaCMS | `@tinacms/mdx` 2.4.2 / ~1.81MB unpacked for that package alone, Apache-2.0 | Good MDX/git visual editing, but content model and backend move toward git/MDX/Tina services. Migration cost and lock-in outweigh benefit for D1/R2 typed blocks. |
| Decap CMS | `decap-cms-app` 3.20.0 / ~31.40MB unpacked, MIT | Mature git-backed form/list CMS, but that is the scary-list model Jon rejected; git publish latency/conflicts and huge bundle. |

Decision: keep custom CMS after overhaul. It is not inadequate for Dave's phone tap-to-edit task; the inadequate part was the old list-first presentation, now removed. dnd-kit was removed with the block list because Move up/down under More actions is clearer and safer on a phone than drag handles.
