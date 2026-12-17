---
'@felleslosninger/minid-elements': minor
---

Designsystemet now comes from `@digdir/digdir-design` (the `digdir` profile) instead of `@digdir/designsystemet-css` and `@digdir/designsystemet-web` directly. This also takes Designsystemet from 1.23 to 1.25.

- `./theme` is the profile's theme rather than one built in this repo. The colours and tokens are the same.
- `./styles` imports `@digdir/digdir-design/digdir/css`, which is Designsystemet's CSS plus the profile's own components. Those are in a new `dd` layer, so add it to your layer order, after `ds`:

  ```css
  @layer theme, base, ds.theme, ds.base, ds.components, dd, components, utilities;
  ```

- `./designsystemet-tailwind` is the profile's Tailwind theme (`theme/index.tailwind.css`) plus our own additions, rather than one built in this repo. Two things differ: `text-sm`, `text-md` and `text-lg` now give Designsystemet's body sizes, and utilities use the `--ds-*` variables directly (`@theme inline`), so `var(--color-*)` and `var(--spacing-*)` only exist where your own CSS or markup refers to them.
- The web components are registered through `@digdir/digdir-design/digdir/web`. If you import `@digdir/designsystemet-css` or `@digdir/designsystemet-web` yourself, switch to `@digdir/digdir-design/digdir/css` and `@digdir/digdir-design/digdir/web` so you do not load Designsystemet twice.
- `./phone-input` now registers all of Designsystemet's web components, not only `ds-suggestion` and the popover polyfill, since `@digdir/digdir-design` has no per-component imports.
