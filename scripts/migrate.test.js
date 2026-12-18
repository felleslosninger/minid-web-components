import assert from 'node:assert/strict';
import { test } from 'node:test';
import { migrate } from '../bin/migrate.js';

const output = (source) => migrate(source).output;
const texts = (messages) => messages.map((each) => each.text);

test('button: variant, size and the default type', () => {
  assert.equal(
    output('<mid-button>Lagre</mid-button>'),
    '<button class="ds-button" type="button">Lagre</button>'
  );
  assert.equal(
    output('<mid-button variant="secondary" size="sm">Avbryt</mid-button>'),
    '<button class="ds-button" data-variant="secondary" data-size="sm" type="button">Avbryt</button>'
  );
  // primary and md are the defaults in Designsystemet too.
  assert.equal(
    output('<mid-button variant="primary" size="md">Ok</mid-button>'),
    '<button class="ds-button" type="button">Ok</button>'
  );
});

test('button: keeps the type, and every other attribute', () => {
  assert.equal(
    output(
      '<mid-button class="mt-4" id="send" type="submit" name="action" value="login" disabled>Send</mid-button>'
    ),
    '<button class="ds-button mt-4" id="send" name="action" value="login" disabled type="submit">Send</button>'
  );
});

test('button: href makes it a link, without a type', () => {
  assert.equal(
    output('<mid-button href="/next" type="button">Neste</mid-button>'),
    '<a class="ds-button" href="/next">Neste</a>'
  );
  assert.equal(
    output('<mid-button th:href="@{/next}">Neste</mid-button>'),
    '<a class="ds-button" th:href="@{/next}">Neste</a>'
  );
});

test('button: loading and iconstyled', () => {
  const result = migrate(
    '<mid-button loading loadingtext="Laster" iconstyled></mid-button>'
  );
  assert.equal(
    result.output,
    '<button class="ds-button" data-icon="true" aria-busy="true" type="button"></button>'
  );
  assert.equal(result.notes.length, 2);
  assert.match(result.notes[0].text, /aria-label/);
  assert.match(result.notes[1].text, /ds-spinner.*"Laster"/);
});

test('button: Lit bindings stay as they are', () => {
  assert.equal(
    output(
      '<mid-button class="${cls} toast" variant=${ifDefined(variant)} ?disabled=${disabled} ?loading=${loading} ?iconstyled=${icon} aria-label="Lukk" @click=${() => (count > 1 ? a() : b())}>Toast</mid-button>'
    ),
    '<button class="ds-button ${cls} toast" ?disabled=${disabled} aria-label="Lukk" @click=${() => (count > 1 ? a() : b())} data-variant=${ifDefined(variant)} data-icon=${icon} aria-busy=${loading} type="button">Toast</button>'
  );
  // A property binding does the same as an attribute on a native element.
  assert.equal(
    output('<mid-button .variant=${variant}>Ok</mid-button>'),
    '<button class="ds-button" data-variant=${variant} type="button">Ok</button>'
  );
  assert.equal(
    output('<mid-button class=${cls}>Ok</mid-button>'),
    '<button class="ds-button ${cls}" type="button">Ok</button>'
  );
});

test('button: classes it cannot merge are reported', () => {
  const lit = migrate(
    '<mid-button class=${classMap({ a: b })}>Ok</mid-button>'
  );
  assert.match(lit.output, /^<button class=\$\{classMap\(\{ a: b \}\)\} /);
  assert.match(lit.notes[0].text, /classMap/);

  const jsx = migrate(
    '<mid-button className={cls} onClick={() => go()}>Ok</mid-button>'
  );
  assert.equal(
    jsx.output,
    '<button className={cls} onClick={() => go()} type="button">Ok</button>'
  );
  assert.match(jsx.notes[0].text, /ds-button.*className/);

  assert.equal(
    output('<mid-button :class="{ wide }">Ok</mid-button>'),
    '<button class="ds-button" :class="{ wide }" type="button">Ok</button>'
  );
});

test('a tag with one attribute per line keeps its layout', () => {
  assert.equal(
    output(
      [
        '    <mid-button',
        '      variant="secondary"',
        '      @click=${save}',
        '    >',
        '      Lagre',
        '    </mid-button>',
        '    <mid-spinner',
        '      label="Laster"',
        '    />',
      ].join('\n')
    ),
    [
      '    <button',
      '      class="ds-button"',
      '      @click=${save}',
      '      data-variant="secondary"',
      '      type="button"',
      '    >',
      '      Lagre',
      '    </button>',
      '    <svg',
      '      class="ds-spinner"',
      '      role="img"',
      '      viewBox="0 0 50 50"',
      '      aria-label="Laster"',
      '    ><circle class="ds-spinner__background" cx="25" cy="25" r="20" fill="none" stroke-width="5"></circle>' +
        '<circle class="ds-spinner__circle" cx="25" cy="25" r="20" fill="none" stroke-width="5"></circle></svg>',
    ].join('\n')
  );
});

test('button: self-closing and nested', () => {
  assert.equal(
    output('<mid-button variant="tertiary" />'),
    '<button class="ds-button" data-variant="tertiary" type="button" />'
  );
  assert.equal(
    output('<mid-button href="/a"><mid-button>inner</mid-button></mid-button>'),
    '<a class="ds-button" href="/a"><button class="ds-button" type="button">inner</button></a>'
  );
});

test('link, paragraph and validation message', () => {
  assert.equal(
    output(
      '<mid-link href="https://digdir.no" target="_blank">Digdir</mid-link>'
    ),
    '<a class="ds-link" href="https://digdir.no" target="_blank">Digdir</a>'
  );
  assert.equal(
    output('<mid-paragraph size="lg" spacing>Tekst</mid-paragraph>'),
    '<p class="ds-paragraph" data-size="lg">Tekst</p>'
  );
  assert.equal(
    output('<mid-validation-message>Feil</mid-validation-message>'),
    '<p class="ds-validation-message">Feil</p>'
  );
  assert.equal(
    output(
      '<mid-validation-message color="success">Ok</mid-validation-message>'
    ),
    '<p class="ds-validation-message" data-color="success">Ok</p>'
  );
});

test('heading: the level becomes the element', () => {
  assert.equal(
    output('<mid-heading level="2" size="xs" spacing>Tittel</mid-heading>'),
    '<h2 class="ds-heading" data-size="xs">Tittel</h2>'
  );
  assert.equal(
    output('<mid-heading>Tittel</mid-heading>'),
    '<h1 class="ds-heading">Tittel</h1>'
  );
});

test('heading: a level it cannot read is left alone and reported', () => {
  const source = '<mid-heading level=${level}>Tittel</mid-heading>';
  const result = migrate(source);
  assert.equal(result.output, source);
  assert.equal(result.rewritten, 0);
  assert.match(result.manual[0].text, /level/);
});

test('label: keeps the medium weight it had by default', () => {
  assert.equal(
    output('<mid-label for="name">Navn</mid-label>'),
    '<label class="ds-label" for="name" data-weight="medium">Navn</label>'
  );
  assert.equal(
    output('<mid-label weight="normal" size="sm">Navn</mid-label>'),
    '<label class="ds-label" data-size="sm" data-weight="regular">Navn</label>'
  );
});

test('spinner: becomes a whole svg', () => {
  assert.equal(
    output('<mid-spinner label="Laster" class="text-xl"></mid-spinner>'),
    '<svg class="ds-spinner text-xl" role="img" viewBox="0 0 50 50" aria-label="Laster">' +
      '<circle class="ds-spinner__background" cx="25" cy="25" r="20" fill="none" stroke-width="5"></circle>' +
      '<circle class="ds-spinner__circle" cx="25" cy="25" r="20" fill="none" stroke-width="5"></circle>' +
      '</svg>'
  );
  assert.match(
    output('<mid-spinner />'),
    /^<svg .*aria-hidden="true">.*<\/svg>$/
  );
});

test('components that need new markup are reported, not changed', () => {
  const source = [
    '<mid-dialog>',
    '  <mid-checkbox name="a">A</mid-checkbox>',
    '  <mid-menu><mid-menu-item>B</mid-menu-item></mid-menu>',
    '</mid-dialog>',
  ].join('\n');
  const result = migrate(source);
  assert.equal(result.output, source);
  assert.deepEqual(
    result.manual.map((each) => [each.line, each.text.split(':')[0]]),
    [
      [1, '<mid-dialog>'],
      [2, '<mid-checkbox>'],
      [3, '<mid-menu>'],
      [3, '<mid-menu-item>'],
    ]
  );
});

test('components that are still here are not touched', () => {
  const source =
    '<mid-textfield label="Navn"></mid-textfield><mid-code-input></mid-code-input><mid-alert open></mid-alert>';
  assert.deepEqual(migrate(source), {
    output: source,
    rewritten: 0,
    notes: [],
    manual: [],
  });
});

test('imports and other references', () => {
  const result = migrate(
    [
      "import '@felleslosninger/minid-elements/button';",
      "import '@felleslosninger/minid-elements/textfield';",
      "import { MinidButton } from '@felleslosninger/minid-elements';",
      "const button = document.querySelector('mid-button');",
      'const css = `mid-button::part(base) { color: red }`;',
      '<a class="mid-button">Still a class</a>',
    ].join('\n')
  );
  assert.doesNotMatch(result.output, /minid-elements\/button/);
  assert.match(result.output, /minid-elements\/textfield/);
  assert.equal(result.rewritten, 1);
  assert.deepEqual(
    result.manual.map((each) => each.line),
    [3, 4, 5]
  );
  assert.deepEqual(texts(result.manual), [
    'MinidButton is still referred to here',
    'mid-button is still referred to here',
    'mid-button is still referred to here',
  ]);
});

test('line numbers are those of the source', () => {
  const result = migrate(
    '<mid-button\n  variant="secondary"\n>\n  A\n</mid-button>\n<mid-dialog></mid-dialog>'
  );
  assert.equal(result.manual[0].line, 6);
});

test('a tag that never ends is reported', () => {
  const source = '<mid-button class="a';
  const result = migrate(source);
  assert.equal(result.output, source);
  assert.match(result.manual[0].text, /could not read/);
});
