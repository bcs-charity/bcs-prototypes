# Prototype npm polish source
Lean main-page polish only; no React conversion or third-party data SaaS.
Lucide icons are inlined into `assets/polish.js` from lucide-static.
Fuse (`polish-search.js`), Leaflet + FullCalendar (`polish-groups.js/css`) and Motion mini (`polish-motion.js`) are lazy bundles loaded only on search, groups/events, or non-reduced-motion reveal respectively.
Leaflet uses CRS.Simple schematic venues with no map tiles, so no visitor IP/location goes to a tile provider.
Rebuild entries with npm scripts in this folder; regenerate `polish.js` by replacing `__ICONS__` in polish-template.js with inner SVG markup from lucide-static icons.
