# Mockup prototype parity layer

Noindex whole-site design prototype. It is a lean static presentation layer generated from the improved twin content base (`react/src/content/page-data/*.json` and `meta.json`), reusing improved-twin assets, language portal, translated native forms and CMS/admin rather than rebuilding those systems.

Regenerate from a fresh `bcs-charity/bcs-prototypes` checkout:

```bash
BCS_REPO_ROOT=/path/to/bcs-prototypes python3 mockup-prototype/tools/sync-from-twin.py
```

The generator preserves `mockup-prototype/assets/style.css` and `app.js`, writes core pages, deliberate alias redirects for legacy/missing twin routes, generated search index, and draft Listen transcript pages when the Whisper transcript pack is present locally. Prototype forms post to the charity Apps Script endpoint; translated forms link to the improved twin routes with `?lang=`. Admin/CMS is a Dave-only link to `../improved-react/admin.html`.

Do not remove noindex or treat this as live. Dave approval is required before any design port into the improved twin or migration.
