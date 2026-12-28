# Bereavement Care — core web translation pack for GPT (enhanced thinking)

Date: 2026-12-28. Status of all output: **draft, native-unchecked**.

## What to give GPT

Give GPT this markdown file **and** the companion JSON in the same prompt:

- `bcs-core-web-translation-gpt-pack-2026-12-28.md` (this file)
- `bcs-core-web-translation-strings-2026-12-28.json` (1,203 source strings, 13,932 English words, 38 core pages + chrome/search/metadata, plus existing portal/form glossary)

That is the whole input. Do not consult other translation services for this run; GPT is the chosen translator. Herald will ingest, validate and integrate the single output file. GPT must not edit the website itself.

## Prompt to paste to GPT

You are translating the core public website text of Bereavement Care and Support, a UK bereavement charity in Harrow and Hillingdon (registered charity no. 1157002, phone 020 8427 5720). The attached JSON contains `source_strings`: 1,203 English strings with exact IDs, extracted from the 38 core pages of the improved website plus header/nav/footer/search/UI/metadata. Blog, news, newsletters, conferences, previous events, donors, testimonials, archive, PDFs and audio are deliberately excluded. The JSON also contains `glossary_existing_translations`: the already-translated language-portal strings (191) and native-form-shell strings (115). Use those as your glossary and style reference so terminology, register and the English-support boundary stay consistent with what is already live. Where a core string matches or closely parallels a glossary string, reuse that translation.

Translate every source string into all seven languages:

- `ro` Romanian (Română)
- `gu` Gujarati (ગુજરાતી)
- `pa` Punjabi (ਪੰਜਾਬੀ, Gurmukhi)
- `ta` Tamil (தமிழ்)
- `ur` Urdu (اردو, right-to-left)
- `pl` Polish (Polski)
- `ar` Arabic (العربية, right-to-left)

### Non-negotiable boundary rules

1. This is **translated information only**. Human support (calls, visits, groups, one-to-one) is in **English**. The charity does **not** provide translators or interpreters. A visitor who needs translation must bring **their own bilingual adult** (family member or trusted friend). Never let any translation imply the charity can support, counsel, visit, call or run groups in the reader's language, or that an interpreter/shared-language volunteer can be promised.
2. Never use wording equivalent to **“preferred language”**. The approved concept is “the language you are using” / “which translated information you used”, plus whether a bilingual adult will help.
3. Never suggest a child should translate. Where the English says bilingual adult, keep “adult” explicit in every language.
4. Urgent-help/crisis wording: translate faithfully, but the English wording remains authoritative. Keep Samaritans 116 123, Shout text SHOUT to 85258, Childline 0800 1111, 999/A&E exactly as numbers/names; do not localise crisis services to other countries.
5. All output is **draft, native-unchecked**. Do not claim native-speaker verification anywhere.
6. Tone: warm, plain, kind, unhurried, suitable for a recently bereaved person with limited English literacy in the target language. Short sentences. No bureaucratic, clinical, salesy or overly formal register. Match the register already used in the glossary for each language (for example Polish uses informal `ty` forms in the existing strings; keep that consistent).
7. Safeguarding, consent, confidentiality and safe-contact strings are high-risk: translate literally and completely, preserving negations exactly (“we will not…”, “only if…”, “within our safeguarding duties”). Do not soften, summarise or omit conditions.

### Preservation rules

- Preserve exactly, untranslated: phone numbers (020 8427 5720, 116 123, 85258, 0800 1111, 999), email addresses, URLs, charity number 1157002, postcodes/addresses, proper names (Bereavement Care, Samaritans, Childline, Shout, GOV.UK, Harrow, Hillingdon, Remembered), prices/amounts/dates/times unless the glossary already localises the format.
- Preserve placeholders exactly: `{phone}`, `{count}`, `{query}` and any `{...}` token must appear unchanged in every language.
- Preserve emoji/symbols where present (❤️, 🔎, ×, ·, —) unless a symbol is meaningless in that language; never add new emoji.
- Keep ALL-CAPS footer labels in caps where the target script has case; for Gujarati/Punjabi/Tamil/Urdu/Arabic, keep them as plain labels without inventing case.
- RTL (`ur`, `ar`): write natural RTL text. Keep embedded phone numbers, emails, URLs, charity number and Latin proper names in their normal left-to-right form inside the sentence; do not reverse digits. Do not add bidi control characters.
- Page titles/descriptions: keep “| Bereavement Care” style suffixes and place names; translate the descriptive part only.
- If an English string is a fragment (button, label, heading), translate it as a fragment of similar length, not a full sentence. Buttons must stay short enough for mobile.
- Do not add explanations, translator notes, alternatives or commentary inside translation values.

### Single output to GitHub — exact instruction

Using your connected GitHub access to repository **`bcs-charity/bcs-prototypes`**:

1. Create **one** new file only: `translation-output/core-web-translations-2026-12-28.json` (create the `translation-output/` folder by creating that file path). Commit it on a new branch named `core-web-translations-2026-12-28` if you can; if branch creation is not available, commit the single file to `main`. **Commit only that one file.** Do not modify, delete, rename or reformat any existing file. Do not open a pull request unless that is the only way you can commit.
2. The file must be valid UTF-8 JSON with exactly this schema:

```json
{
  "schema": "bcs-core-web-translations/1",
  "date": "2026-12-28",
  "status": "draft-native-unchecked",
  "languages": ["ro", "gu", "pa", "ta", "ur", "pl", "ar"],
  "source_string_count": 1203,
  "translations": {
    "page.index.title": {
      "ro": "…", "gu": "…", "pa": "…", "ta": "…",
      "ur": "…", "pl": "…", "ar": "…"
    }
  }
}
```

3. `translations` must contain **exactly the 1,203 source IDs** from `source_strings` — no missing IDs, no extra IDs, no renamed IDs. Every ID must have exactly the seven language keys `ro, gu, pa, ta, ur, pl, ar`, each a non-empty string. Do not include the English source, glossary, or notes in the output file.
4. Before committing, run your own validation (below) and fix any failure. After committing, reply in chat with only: the branch name, the commit SHA, the file path, the ID count you validated, and confirmation that no other file was changed. If GitHub access fails, say so plainly and instead provide the complete JSON as a single downloadable file; do not paste 1,203×7 translations into chat text and do not split the output across multiple files or messages.

### Validation checklist GPT must run before committing

- [ ] JSON parses; schema/date/status/languages exactly as above.
- [ ] Translation ID set equals source ID set exactly (1,203; diff is empty both ways).
- [ ] Every ID has exactly 7 non-empty language strings; no nulls, no English left untranslated except proper names/numbers/URLs.
- [ ] Every `{placeholder}` in a source string appears unchanged in all 7 translations of that ID.
- [ ] Phone numbers, charity number 1157002, emails and URLs unchanged wherever present in source.
- [ ] No translation contains “preferred language” or its equivalent concept; boundary strings still say support is in English, no translators provided, own bilingual adult.
- [ ] Crisis numbers/names unchanged; no non-UK crisis services introduced.
- [ ] Urdu/Arabic are natural RTL with digits/Latin names unreversed; no bidi control characters anywhere.
- [ ] Buttons/labels remain short fragments; titles keep Bereavement Care suffix.
- [ ] Only one file committed; no existing file touched.

## Herald ingestion notes (not for GPT to act on)

- Expected output: `translation-output/core-web-translations-2026-12-28.json` in `bcs-charity/bcs-prototypes`, 1,203 IDs × 7 languages = 8,421 translated strings.
- On receipt: validate schema/ID set/placeholders/numbers, spot-check boundary, safeguarding, consent, crisis and safe-contact strings against glossary, then integrate behind language selection with draft/native-unchecked warning. Dave approval before anything goes live; native-speaker workbooks to be refreshed with new strings, distribution still Dave's decision.
- Source extraction caveat: strings extracted 2026-12-28 from local repo page-data (38 core pages; identical English deduplicated to first ID with `also_on` recorded). Checkout may lag Dave's latest main edits by a few strings; reconcile ID set against fresh main at ingestion and queue any delta as a small follow-up pack, not a re-run.

## Counts

- Core pages: 38 (404, about, help, children, contact, groups, FAQs, donate, training, safeguarding, privacy/GDPR, resources, trustees, membership, volunteering/join team, understanding grief, what to expect, visits/referrals, search, etc.)
- Source strings: 1,203 unique (page titles/descriptions/H1s + visible text + ~44 chrome + ~17 search/UI)
- English words: 13,932
- Output size: 8,421 translated strings
- Glossary supplied: 191 portal + 115 form-shell strings × 8 languages (en + 7)
