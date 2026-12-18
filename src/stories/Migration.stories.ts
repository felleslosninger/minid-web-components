import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';
import '../components/icon/icon.component';

/**
 * Designsystemet's markup for each `mid-*` component that was removed.
 * Every story is the "after" of one row in the migration guide.
 */
const meta: Meta = {
  title: 'Migration',
};

export default meta;

type Story = StoryObj;

const spinner = (label?: string) => html`
  <svg
    class="ds-spinner"
    role="img"
    viewBox="0 0 50 50"
    aria-label=${label ?? ''}
    aria-hidden=${label ? 'false' : 'true'}
  >
    <circle
      class="ds-spinner__background"
      cx="25"
      cy="25"
      r="20"
      fill="none"
      stroke-width="5"
    ></circle>
    <circle
      class="ds-spinner__circle"
      cx="25"
      cy="25"
      r="20"
      fill="none"
      stroke-width="5"
    ></circle>
  </svg>
`;

export const Button: Story = {
  render: () => html`
    <div class="flex flex-wrap items-center gap-4">
      <button class="ds-button" type="button">Primary</button>
      <button class="ds-button" data-variant="secondary" type="button">
        Secondary
      </button>
      <button class="ds-button" data-variant="tertiary" type="button">
        Tertiary
      </button>
      <button class="ds-button" data-size="sm" type="button">Small</button>
      <button class="ds-button" type="button" disabled>Disabled</button>
      <button class="ds-button" type="button" aria-busy="true">
        ${spinner()} Laster
      </button>
      <button
        class="ds-button"
        data-icon="true"
        data-variant="tertiary"
        type="button"
        aria-label="Lukk"
      >
        <mid-icon name="xmark"></mid-icon>
      </button>
      <a class="ds-button" href="https://designsystemet.no">Link</a>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const button = canvasElement.querySelector('button')!;
    // The class is styled by Designsystemet's CSS: a filled accent button.
    await expect(getComputedStyle(button).backgroundColor).not.toBe(
      'rgba(0, 0, 0, 0)'
    );
  },
};

export const Link: Story = {
  render: () => html`
    <p class="ds-paragraph">
      Les mer på
      <a class="ds-link" href="https://designsystemet.no">designsystemet.no</a>
    </p>
  `,
};

export const Typography: Story = {
  render: () => html`
    <h2 class="ds-heading" data-size="lg">Heading</h2>
    <p class="ds-paragraph" data-size="md">Paragraph</p>
    <label class="ds-label" data-weight="medium" for="migration-label-input">
      Label
    </label>
    <input class="ds-input" id="migration-label-input" type="text" />
    <p class="ds-validation-message" data-color="danger">Validation message</p>
  `,
};

export const Spinner: Story = {
  render: () => spinner('Laster'),
};

export const Checkbox: Story = {
  render: () => html`
    <ds-field class="ds-field">
      <input class="ds-input" type="checkbox" name="terms" value="yes" />
      <label class="ds-label" data-weight="regular">
        Godkjenn vilkår for å fortsette
      </label>
      <div data-field="description">Du må godkjenne for å gå videre</div>
    </ds-field>
  `,
  play: async ({ canvasElement, userEvent }) => {
    const input = canvasElement.querySelector('input')!;
    // <ds-field> connects the label to the input.
    await userEvent.click(canvasElement.querySelector('label')!);
    await expect(input.checked).toBe(true);
  },
};

export const Radio: Story = {
  render: () => html`
    <fieldset class="ds-fieldset">
      <legend class="ds-label">Hva med å velge en ting?</legend>
      <ds-field class="ds-field">
        <input class="ds-input" type="radio" name="berry" value="gooseberry" />
        <label class="ds-label" data-weight="regular">Stikkelsbær</label>
      </ds-field>
      <ds-field class="ds-field">
        <input class="ds-input" type="radio" name="berry" value="currant" />
        <label class="ds-label" data-weight="regular">Rips</label>
      </ds-field>
      <ds-field class="ds-field">
        <input
          class="ds-input"
          type="radio"
          name="berry"
          value="rock"
          disabled
        />
        <label class="ds-label" data-weight="regular">Rockemusikk</label>
      </ds-field>
    </fieldset>
  `,
};

export const RadioButton: Story = {
  render: () => html`
    <fieldset
      class="ds-toggle-group"
      focusgroup="radiogroup"
      aria-label="Filter"
    >
      <label class="ds-button">
        <input type="radio" name="filter" value="inbox" checked />
        Innboks
      </label>
      <label class="ds-button">
        <input type="radio" name="filter" value="drafts" />
        Utkast
      </label>
      <label class="ds-button">
        <input type="radio" name="filter" value="sent" />
        Sendt
      </label>
    </fieldset>
  `,
};

export const Search: Story = {
  render: () => html`
    <ds-field class="ds-field">
      <label class="ds-label">Søk</label>
      <form class="dd-search">
        <input class="ds-input" type="search" placeholder=" " name="q" />
        <button type="reset" aria-label="Tøm"></button>
      </form>
    </ds-field>
  `,
};

export const Tooltip: Story = {
  decorators: [(story) => html`<div class="m-16">${story()}</div>`],
  render: () => html`
    <button
      class="ds-button"
      type="button"
      data-tooltip="Her er en liten tekst"
      data-placement="top"
    >
      Trigger
    </button>
  `,
};

export const Helptext: Story = {
  decorators: [(story) => html`<div class="m-16">${story()}</div>`],
  render: () => html`
    <button
      class="ds-button"
      data-icon="true"
      data-variant="tertiary"
      type="button"
      aria-label="Hjelp"
      popovertarget="migration-helptext"
    >
      <mid-icon name="questionmark-circle" library="system"></mid-icon>
    </button>
    <div
      class="ds-popover"
      id="migration-helptext"
      popover
      data-color="info"
      data-placement="top"
    >
      Her er en hjelpetekst som forklarer feltet.
    </div>
  `,
  play: async ({ canvasElement, userEvent }) => {
    const popover = canvasElement.querySelector<HTMLElement>('.ds-popover')!;
    await userEvent.click(canvasElement.querySelector('button')!);
    await waitFor(() => expect(popover.matches(':popover-open')).toBe(true));
    popover.hidePopover();
  },
};

export const Dropdown: Story = {
  decorators: [(story) => html`<div class="mb-40">${story()}</div>`],
  render: () => html`
    <button class="ds-button" type="button" popovertarget="migration-dropdown">
      Nedtrekk
    </button>
    <div
      class="ds-dropdown"
      id="migration-dropdown"
      popover
      data-placement="bottom-start"
    >
      <ul>
        <li>
          <a class="ds-button" data-variant="tertiary" href="#">En lenke</a>
        </li>
        <li>
          <button class="ds-button" data-variant="tertiary" type="button">
            Interessante ting
          </button>
        </li>
        <li>
          <button class="ds-button" data-variant="tertiary" type="button">
            Logg ut
          </button>
        </li>
      </ul>
    </div>
  `,
  play: async ({ canvasElement, userEvent }) => {
    const dropdown = canvasElement.querySelector<HTMLElement>('.ds-dropdown')!;
    await userEvent.click(canvasElement.querySelector('button')!);
    await waitFor(() => expect(dropdown.matches(':popover-open')).toBe(true));
    dropdown.hidePopover();
  },
};

export const Combobox: Story = {
  decorators: [(story) => html`<div class="mb-56 w-80">${story()}</div>`],
  render: () => html`
    <ds-field class="ds-field">
      <label class="ds-label">Velg et land</label>
      <ds-suggestion class="ds-suggestion">
        <input class="ds-input" type="text" name="country" placeholder="" />
        <del aria-label="Tøm" hidden></del>
        <u-datalist data-sr-singular="%d land" data-sr-plural="%d land">
          <u-option label="Norge" value="Norge">Norge</u-option>
          <u-option label="Sverige" value="Sverige">Sverige</u-option>
          <u-option label="Danmark" value="Danmark">Danmark</u-option>
        </u-datalist>
      </ds-suggestion>
    </ds-field>
  `,
};

export const Dialog: Story = {
  render: () => html`
    <button
      class="ds-button"
      type="button"
      command="show-modal"
      commandfor="migration-dialog"
    >
      Åpne dialog
    </button>
    <dialog class="ds-dialog" id="migration-dialog" closedby="any">
      <button
        class="ds-button"
        data-icon="true"
        data-variant="tertiary"
        data-color="neutral"
        type="button"
        aria-label="Lukk"
        command="close"
        commandfor="migration-dialog"
      ></button>
      <h2 class="ds-heading">Dialog-tittel</h2>
      <p class="ds-paragraph">Innholdet i dialogen.</p>
      <div class="mt-4 flex gap-4">
        <button
          class="ds-button"
          type="button"
          command="close"
          commandfor="migration-dialog"
        >
          Lagre
        </button>
        <button
          class="ds-button"
          data-variant="secondary"
          type="button"
          command="close"
          commandfor="migration-dialog"
        >
          Avbryt
        </button>
      </div>
    </dialog>
  `,
  play: async ({ canvasElement, userEvent }) => {
    const dialog = canvasElement.querySelector('dialog')!;
    await userEvent.click(canvasElement.querySelector('button')!);
    await waitFor(() => expect(dialog.open).toBe(true));
    dialog.close();
  },
};
