---
'@felleslosninger/minid-elements': minor
---

Removed every component that Designsystemet already covers. Write Designsystemet's HTML instead; its styles and web components are loaded together with MinID Elements. The Migration page in Storybook has before and after for each one.

`npx @felleslosninger/minid-elements <folder>` shows what a migration script would change, and `--write` makes it change the files. It rewrites `mid-button`, `mid-link`, `mid-heading`, `mid-paragraph`, `mid-label`, `mid-validation-message` and `mid-spinner`, and lists the rest with file and line.

Removed, with what to use instead:

- `mid-button`: `<button class="ds-button">` or `<a class="ds-button">`. `mid-button` was `type="button"` by default and a native button is `type="submit"`, so always write the type.
- `mid-link`: `<a class="ds-link">`
- `mid-heading`: `<h1 class="ds-heading">` to `<h6 class="ds-heading">`
- `mid-paragraph`: `<p class="ds-paragraph">`
- `mid-label`: `<label class="ds-label">`
- `mid-validation-message`: `<p class="ds-validation-message">`
- `mid-spinner`: `<svg class="ds-spinner">`
- `mid-checkbox`: `<ds-field>` with `<input class="ds-input" type="checkbox">`
- `mid-radio-group` with `mid-radio`: `<fieldset class="ds-fieldset">` with radio inputs
- `mid-radio-group` with `mid-radio-button`: `<fieldset class="ds-toggle-group">`
- `mid-search`: `<form class="dd-search">`
- `mid-tooltip`: `data-tooltip` on the trigger
- `mid-helptext`: a button with `popovertarget` and a `<div class="ds-popover">`
- `mid-dropdown`, `mid-menu`, `mid-menu-item`: a button with `popovertarget` and a `<div class="ds-dropdown">`
- `mid-combobox`: `<ds-suggestion>`
- `mid-popup`: the `popover` attribute with `ds-popover` or `ds-dropdown`
- `mid-dialog`: `<dialog class="ds-dialog">`

Still here: `mid-alert`, `mid-code-input`, `mid-code-input-old`, `mid-countdown`, `mid-icon`, `mid-language-selector`, `mid-phone-input`, `mid-qr-code`, `mid-step-indicator` and `mid-textfield`.

Also removed:

- The package exports and the classes in the main entry for the components above, for example `@felleslosninger/minid-elements/button` and `MinidButton`.
- The `MidSelectEvent` type and the `mid-select` event.
- The `close`, `loading` and `helpText` keys in `ComponentTranslations`.
- The `.mid-scroll-lock` rules in `./globals`.
- The dependencies `@floating-ui/dom`, `@floating-ui/utils` and `composed-offset-position`.
