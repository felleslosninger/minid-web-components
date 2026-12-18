#!/usr/bin/env node
/**
 * Rewrites the removed `mid-*` wrapper components to Designsystemet's HTML.
 *
 *   npx @felleslosninger/minid-elements src            # shows what would change
 *   npx @felleslosninger/minid-elements src --write    # changes the files
 *
 * It works on text, not on a parsed document, so it handles HTML, Thymeleaf,
 * Lit templates and JSX alike. It rewrites the components that map one to one
 * to an element with a class, and lists the rest for you to do by hand.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const GUIDE = 'https://elements.minid.no/?path=/docs/migration--docs';

const DEFAULT_EXTENSIONS = [
  'html',
  'htm',
  'js',
  'jsx',
  'mjs',
  'ts',
  'tsx',
  'vue',
  'svelte',
  'astro',
  'md',
  'mdx',
  'css',
  'scss',
  'hbs',
  'njk',
  'jsp',
  'ftl',
  'jte',
  'php',
];

const IGNORED_DIRECTORIES = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'target',
  'out',
  'coverage',
  'storybook-static',
]);

const SPINNER_CIRCLES =
  '<circle class="ds-spinner__background" cx="25" cy="25" r="20" fill="none" stroke-width="5"></circle>' +
  '<circle class="ds-spinner__circle" cx="25" cy="25" r="20" fill="none" stroke-width="5"></circle>';

/** Components that need new markup around them, so they are only reported. */
const MANUAL = {
  'mid-checkbox': '<ds-field> with <input class="ds-input" type="checkbox">',
  'mid-radio-group':
    '<fieldset class="ds-fieldset"> or <fieldset class="ds-toggle-group">',
  'mid-radio': '<ds-field> with <input class="ds-input" type="radio">',
  'mid-radio-button': '<label class="ds-button"> with a radio input',
  'mid-search': '<form class="dd-search">',
  'mid-tooltip': 'data-tooltip on the trigger',
  'mid-helptext': 'a button with popovertarget and a <div class="ds-popover">',
  'mid-dropdown': 'a button with popovertarget and a <div class="ds-dropdown">',
  'mid-menu': '<ul> inside the <div class="ds-dropdown">',
  'mid-menu-item': '<li> with a <button class="ds-button"> or a link',
  'mid-combobox': '<ds-suggestion>',
  'mid-popup': 'the popover attribute with ds-popover or ds-dropdown',
  'mid-dialog': '<dialog class="ds-dialog">',
};

/**
 * An attribute is kept as the text it was written as, so `?disabled=${x}`,
 * `th:href="@{/next}"` and `onClick={save}` come out the way they went in.
 *
 * @typedef {object} Attribute
 * @property {string} raw - Name as written, e.g. `?disabled` or `th:href`.
 * @property {string} prefix - Binding prefix, e.g. `?`, `.`, `:` or `th:`.
 * @property {string} name - Name without the prefix, lower-cased.
 * @property {string} suffix - `]` of an Angular binding, otherwise empty.
 * @property {string | null} value - Value as written, with its quotes.
 * @property {string | null} text - The value when it is plain text.
 */

const BINDING = /^(\[attr\.|\[|v-bind:|th:|[.?:@])?(.*?)(\])?$/s;

/** @returns {Attribute} */
const attribute = (raw, value) => {
  const [, prefix = '', name, suffix = ''] = BINDING.exec(raw);
  const quoted = value && /^(["']).*\1$/s.test(value);
  const inner = quoted ? value.slice(1, -1) : value;
  const dynamic =
    prefix !== '' || (value !== null && /\$\{|\{\{|^\{/.test(value));
  return {
    raw,
    prefix,
    name: name.toLowerCase(),
    suffix,
    value,
    text: dynamic ? null : (inner ?? ''),
  };
};

/** Finds the end of a `{…}` or `${…}` expression that starts at `start`. */
const skipBraces = (source, start) => {
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    const char = source[i];
    if (char === '"' || char === "'" || char === '`') {
      i = skipString(source, i);
    } else if (char === '{') {
      depth++;
    } else if (char === '}' && --depth === 0) {
      return i + 1;
    }
  }
  return -1;
};

/** Finds the last character of the string that starts at `start`. */
const skipString = (source, start) => {
  const quote = source[start];
  for (let i = start + 1; i < source.length; i++) {
    if (source[i] === '\\') {
      i++;
    } else if (quote === '`' && source[i] === '$' && source[i + 1] === '{') {
      i = skipBraces(source, i + 1) - 1;
      if (i < 0) return source.length;
    } else if (source[i] === quote) {
      return i;
    }
  }
  return source.length;
};

/** Finds the end of a quoted attribute value, which may hold `${…}`. */
const skipQuoted = (source, start) => {
  const quote = source[start];
  for (let i = start + 1; i < source.length; i++) {
    if (source[i] === '$' && source[i + 1] === '{') {
      i = skipBraces(source, i + 1) - 1;
      if (i < 0) return -1;
    } else if (source[i] === quote) {
      return i + 1;
    }
  }
  return -1;
};

/**
 * Reads the attributes of an opening tag, from just after the tag name.
 *
 * @returns {{ attributes: Attribute[], end: number, selfClosing: boolean,
 *   layout: { before: string, after: string } } | null} `null` when the tag
 *   never ends. `layout` is the whitespace before the first attribute and
 *   after the last.
 */
const readAttributes = (source, start) => {
  const attributes = [];
  const layout = (end) => ({
    before: /^\s*/.exec(source.slice(start, end))[0],
    after: /\s*$/.exec(source.slice(start, end))[0],
  });
  let i = start;
  while (i < source.length) {
    if (/\s/.test(source[i])) {
      i++;
    } else if (source[i] === '>') {
      return { attributes, end: i + 1, selfClosing: false, layout: layout(i) };
    } else if (source[i] === '/' && source[i + 1] === '>') {
      return { attributes, end: i + 2, selfClosing: true, layout: layout(i) };
    } else if (source[i] === '{' || source.startsWith('${', i)) {
      // An expression where an attribute goes: `${ref(x)}` or `{...props}`.
      const end = skipBraces(source, source.indexOf('{', i));
      if (end < 0) return null;
      attributes.push(attribute(source.slice(i, end), null));
      i = end;
    } else {
      const nameStart = i;
      while (i < source.length && !/[\s=>]/.test(source[i])) {
        if (source[i] === '/' && source[i + 1] === '>') break;
        i++;
      }
      const raw = source.slice(nameStart, i);
      if (raw === '') return null;
      let value = null;
      if (source[i] === '=') {
        const valueStart = ++i;
        if (source[i] === '"' || source[i] === "'") {
          i = skipQuoted(source, i);
        } else if (source[i] === '{') {
          i = skipBraces(source, i);
        } else if (source[i] === '$' && source[i + 1] === '{') {
          i = skipBraces(source, i + 1);
        } else {
          while (i < source.length && !/[\s>]/.test(source[i])) i++;
        }
        if (i < 0) return null;
        value = source.slice(valueStart, i);
      }
      attributes.push(attribute(raw, value));
    }
  }
  return null;
};

const print = ({ raw, value }) => (value === null ? raw : `${raw}=${value}`);

/**
 * Writes an opening tag. A tag that had one attribute per line keeps that
 * layout, with the indentation it had.
 */
const tag = (name, attributes, { before, after }, selfClosing = false) => {
  const separator = before.includes('\n') ? before : ' ';
  const end = after.includes('\n') ? after : '';
  const close = selfClosing ? `${end || ' '}/>` : `${end}>`;
  return `<${[name, ...attributes.map(print)].join(separator)}${close}`;
};

/** A plain attribute, as opposed to one read from the source. */
const plain = (name, text) =>
  attribute(name, text === null ? null : `"${text}"`);

/** Renames an attribute and keeps its binding, e.g. `?loading` to `?aria-busy`. */
const rename = (from, name) => {
  // A Lit property binding has no meaning on a native element. As an
  // attribute it does the same.
  const prefix = from.prefix === '.' ? '' : from.prefix;
  return { ...from, raw: `${prefix}${name}${from.suffix}`, prefix, name };
};

/** Takes the attribute called `name` out of `attributes` and returns it. */
const take = (attributes, name) => {
  const index = attributes.findIndex((each) => each.name === name);
  return index < 0 ? undefined : attributes.splice(index, 1)[0];
};

/**
 * Puts the Designsystemet class first in the element's class attribute.
 *
 * @param {string[]} notes - Gets a note when the class could not be merged.
 */
const addClass = (attributes, className, notes) => {
  const existing =
    attributes.find((each) => each.raw === 'class') ??
    attributes.find((each) => each.raw === 'className') ??
    attributes.find((each) => each.name === 'class');
  if (!existing || (existing.prefix !== '' && existing.prefix !== 'th:')) {
    // A bound class, as in Vue and Angular, is added to the static one.
    attributes.unshift(plain('class', className));
  } else if (existing.prefix === 'th:') {
    // th:class replaces the class attribute.
    attributes.unshift(plain('class', className));
    notes.push('th:class replaces the class: use th:classappend');
  } else if (/^["']/.test(existing.value ?? '')) {
    existing.value = `${existing.value[0]}${className} ${existing.value.slice(1)}`;
  } else if (existing.raw === 'class' && existing.value?.startsWith('${')) {
    if (/classMap\(/.test(existing.value)) {
      notes.push(`add "${className}" to the classMap() in the class attribute`);
    } else {
      existing.value = `"${className} ${existing.value}"`;
    }
  } else {
    notes.push(`add the class "${className}" to ${existing.raw}`);
  }
};

/** Moves `from` to `data-<to>`, and drops it when it has the default value. */
const toData = (attributes, from, to, fallback, rewrite = {}) => {
  const found = take(attributes, from);
  if (!found) return;
  const text = rewrite[found.text] ?? found.text;
  if (text !== null && text === fallback) return;
  const renamed = rename(found, `data-${to}`);
  attributes.push(text === null ? renamed : plain(`data-${to}`, text));
};

/**
 * One function per component that can be rewritten. Each gets the attributes
 * of the opening tag and returns the element to write instead, or `null` to
 * leave the element as it is. `notes` are things the user must look at.
 *
 * @type {Record<string, (attributes: Attribute[], notes: string[]) =>
 *   { name: string, attributes: Attribute[], content?: string } | null>}
 */
const REWRITE = {
  'mid-button'(attributes, notes) {
    const href = attributes.find((each) => each.name === 'href');
    const type = take(attributes, 'type');
    addClass(attributes, 'ds-button', notes);
    toData(attributes, 'variant', 'variant', 'primary');
    toData(attributes, 'size', 'size', 'md');

    const icon = take(attributes, 'iconstyled');
    if (icon) {
      // `?data-icon` would write data-icon="" for true, so it becomes a plain
      // binding, which writes "true" or "false".
      attributes.push(
        icon.value === null
          ? plain('data-icon', 'true')
          : rename({ ...icon, prefix: '' }, 'data-icon')
      );
      if (!attributes.some((each) => each.name === 'aria-label')) {
        notes.push('give the icon button an aria-label');
      }
    }

    const loading = take(attributes, 'loading');
    const loadingText = take(attributes, 'loadingtext');
    if (loading) {
      // `?aria-busy` would write aria-busy="" for true, so it becomes a
      // plain binding, which writes "true" or "false".
      attributes.push(
        loading.value === null
          ? plain('aria-busy', 'true')
          : rename({ ...loading, prefix: '' }, 'aria-busy')
      );
      notes.push(
        'loading: put a <svg class="ds-spinner"> in the button' +
          (loadingText ? ` with the text ${loadingText.value}` : '') +
          ', and disable it while it loads'
      );
    } else if (loadingText) {
      notes.push(`loadingtext ${loadingText.value} was removed`);
    }

    if (href) {
      if (href.prefix === '.') Object.assign(href, rename(href, 'href'));
      if (/ifDefined|undefined|nothing|\?/.test(href.value ?? '')) {
        notes.push('became a link: use a <button> when there is no href');
      }
      return { name: 'a', attributes };
    }
    // mid-button was type="button" unless told otherwise. A native button is
    // type="submit".
    attributes.push(type ? rename(type, 'type') : plain('type', 'button'));
    return { name: 'button', attributes };
  },

  'mid-link'(attributes, notes) {
    addClass(attributes, 'ds-link', notes);
    return { name: 'a', attributes };
  },

  'mid-heading'(attributes, notes) {
    const level = take(attributes, 'level');
    if (level && !/^[1-6]$/.test(level.text ?? '')) {
      notes.push(`level ${level.value} is not a number from 1 to 6`);
      return null;
    }
    take(attributes, 'spacing');
    addClass(attributes, 'ds-heading', notes);
    toData(attributes, 'size', 'size', 'md');
    return { name: `h${level?.text ?? 1}`, attributes };
  },

  'mid-paragraph'(attributes, notes) {
    take(attributes, 'spacing');
    addClass(attributes, 'ds-paragraph', notes);
    toData(attributes, 'size', 'size', 'md');
    return { name: 'p', attributes };
  },

  'mid-label'(attributes, notes) {
    take(attributes, 'spacing');
    addClass(attributes, 'ds-label', notes);
    toData(attributes, 'size', 'size', 'md');
    // mid-label was medium by default. ds-label is semibold.
    if (!attributes.some((each) => each.name === 'weight')) {
      attributes.push(plain('data-weight', 'medium'));
    }
    toData(attributes, 'weight', 'weight', undefined, { normal: 'regular' });
    return { name: 'label', attributes };
  },

  'mid-validation-message'(attributes, notes) {
    addClass(attributes, 'ds-validation-message', notes);
    toData(attributes, 'color', 'color', 'danger');
    return { name: 'p', attributes };
  },

  'mid-spinner'(attributes, notes) {
    const label = take(attributes, 'label');
    addClass(attributes, 'ds-spinner', notes);
    attributes.push(plain('role', 'img'), plain('viewBox', '0 0 50 50'));
    attributes.push(
      label && label.text !== ''
        ? rename(label, 'aria-label')
        : plain('aria-hidden', 'true')
    );
    return { name: 'svg', attributes, content: SPINNER_CIRCLES };
  },
};

const REMOVED = [...Object.keys(REWRITE), ...Object.keys(MANUAL)];

// Longest first, so `mid-menu-item` is tried before `mid-menu`.
const NAMES = REMOVED.map((name) => name.slice(4))
  .sort((a, b) => b.length - a.length)
  .join('|');

const TAG = new RegExp(`<(/?)(mid-(?:${NAMES}))(?![\\w-])`, 'g');
const MENTION = new RegExp(`(?<![\\w.</-])mid-(?:${NAMES})(?![\\w-])`, 'g');
const IMPORT = new RegExp(
  `^[ \\t]*import\\s+(['"])@felleslosninger/minid-elements/(?:${NAMES})\\1;?[ \\t]*\\r?\\n`,
  'gm'
);
const CLASS_NAME = new RegExp(
  `\\bMinid(?:${REMOVED.map((name) =>
    name
      .slice(4)
      .split('-')
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join('')
  )
    .sort((a, b) => b.length - a.length)
    .join('|')})\\b`,
  'g'
);

const IN_CLASS = /\bclass(?:Name)?=["'][^"']*$/;

const lineOf = (source, index) => source.slice(0, index).split('\n').length;

/**
 * @typedef {object} Message
 * @property {number} line - Line in the source, counted from 1.
 * @property {string} text
 *
 * @typedef {object} Result
 * @property {string} output - The migrated source.
 * @property {number} rewritten - How many elements were rewritten.
 * @property {Message[]} notes - Rewritten elements that need a look.
 * @property {Message[]} manual - Things that were left for the user.
 *   Lines in both are lines of the source, not of the output.
 */

/**
 * Migrates one file's contents.
 *
 * @param {string} source
 * @returns {Result}
 */
export const migrate = (source) => {
  /** @type {Message[]} */
  const notes = [];
  /** @type {Message[]} */
  const manual = [];
  // What each open, removed element's closing tag becomes: a tag name, '' to
  // drop it, or null to leave it.
  /** @type {Record<string, (string | null)[]>} */
  const open = {};
  let rewritten = 0;
  let output = '';
  let position = 0;

  for (const match of source.matchAll(TAG)) {
    const [text, closing, name] = match;
    if (match.index < position) continue;
    const line = lineOf(source, match.index);
    const rewrite = REWRITE[name];

    if (closing) {
      const end = source.indexOf('>', match.index) + 1;
      const replacement = open[name]?.pop();
      if (end === 0 || replacement == null) continue;
      output += source.slice(position, match.index);
      output += replacement === '' ? '' : `</${replacement}>`;
      position = end;
      continue;
    }

    if (!rewrite) {
      manual.push({ line, text: `<${name}>: use ${MANUAL[name]}` });
      continue;
    }

    const read = readAttributes(source, match.index + text.length);
    if (!read) {
      manual.push({ line, text: `<${name}>: could not read the tag` });
      continue;
    }

    const elementNotes = [];
    const element = rewrite(read.attributes, elementNotes);
    for (const note of elementNotes) {
      (element ? notes : manual).push({ line, text: `<${name}>: ${note}` });
    }
    if (!element) {
      if (!read.selfClosing) (open[name] ??= []).push(null);
      continue;
    }

    output += source.slice(position, match.index);
    if (element.content !== undefined) {
      output += `${tag(element.name, element.attributes, read.layout)}${element.content}</${element.name}>`;
      if (!read.selfClosing) (open[name] ??= []).push('');
    } else {
      output += tag(
        element.name,
        element.attributes,
        read.layout,
        read.selfClosing
      );
      if (!read.selfClosing) (open[name] ??= []).push(element.name);
    }
    position = read.end;
    rewritten++;
  }
  output += source.slice(position);

  // An import of a removed component for its side effect has nothing left to
  // do.
  const removedImports = [...output.matchAll(IMPORT)].length;
  if (removedImports > 0) {
    output = output.replace(IMPORT, '');
    rewritten += removedImports;
  }

  // Whatever else names a removed component: selectors, querySelector(),
  // createElement(), imported classes. Read from the source, so every line
  // number is one in the file as it was.
  for (const pattern of [MENTION, CLASS_NAME]) {
    for (const match of source.matchAll(pattern)) {
      const line = lineOf(source, match.index);
      const lineStart = source.lastIndexOf('\n', match.index) + 1;
      // `class="mid-button"` is the CSS class, which is still here.
      if (IN_CLASS.test(source.slice(lineStart, match.index))) continue;
      const text = `${match[0]} is still referred to here`;
      if (!manual.some((each) => each.line === line && each.text === text)) {
        manual.push({ line, text });
      }
    }
  }

  const byLine = (a, b) => a.line - b.line;
  return {
    output,
    rewritten,
    notes: notes.sort(byLine),
    manual: manual.sort(byLine),
  };
};

/** Lists the files to migrate under `target`, which is a file or a folder. */
const collect = (target, extensions, files = []) => {
  const stat = fs.statSync(target);
  if (stat.isFile()) {
    files.push(target);
  } else if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
      const entryPath = path.join(target, entry.name);
      if (entry.isDirectory()) {
        if (!IGNORED_DIRECTORIES.has(entry.name)) {
          collect(entryPath, extensions, files);
        }
      } else if (extensions.has(path.extname(entry.name).slice(1))) {
        files.push(entryPath);
      }
    }
  }
  return files;
};

const HELP = `Rewrites the removed mid-* components to Designsystemet's HTML.

Usage: minid-elements-migrate [options] <file or folder>...

Options:
  --write        Change the files. Without it, nothing is written.
  --ext <list>   File extensions to look in, comma separated.
                 Default: ${DEFAULT_EXTENSIONS.join(',')}
  --help         Show this text.

Rewritten: ${Object.keys(REWRITE).join(', ')}
Listed for you to do by hand: ${Object.keys(MANUAL).join(', ')}

Guide: ${GUIDE}
`;

const main = (args) => {
  const targets = [];
  let write = false;
  let extensions = new Set(DEFAULT_EXTENSIONS);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--write') {
      write = true;
    } else if (args[i] === '--ext') {
      extensions = new Set(
        (args[++i] ?? '')
          .split(',')
          .map((each) => each.trim().replace(/^\./, ''))
      );
    } else if (args[i] === '--help' || args[i] === '-h') {
      console.log(HELP);
      return 0;
    } else if (args[i].startsWith('-')) {
      console.error(`Unknown option ${args[i]}\n\n${HELP}`);
      return 1;
    } else {
      targets.push(args[i]);
    }
  }
  if (targets.length === 0) {
    console.error(HELP);
    return 1;
  }

  const missing = targets.filter((target) => !fs.existsSync(target));
  if (missing.length > 0) {
    console.error(`Not found: ${missing.join(', ')}`);
    return 1;
  }

  const files = targets.flatMap((target) => collect(target, extensions));
  let changedFiles = 0;
  let rewritten = 0;
  let manual = 0;

  for (const file of files) {
    const source = fs.readFileSync(file, 'utf-8');
    const result = migrate(source);
    if (result.rewritten === 0 && result.manual.length === 0) continue;

    const changed = result.output !== source;
    if (changed) {
      changedFiles++;
      if (write) fs.writeFileSync(file, result.output, 'utf-8');
    }
    rewritten += result.rewritten;
    manual += result.manual.length;

    console.log(`\n${file}`);
    if (result.rewritten > 0) {
      console.log(
        `  ${write ? 'Rewrote' : 'Would rewrite'} ${result.rewritten}.`
      );
    }
    for (const { line, text } of result.notes) {
      console.log(`  ${file}:${line}  Check: ${text}`);
    }
    for (const { line, text } of result.manual) {
      console.log(`  ${file}:${line}  By hand: ${text}`);
    }
  }

  console.log(
    `\n${files.length} files read. ` +
      `${write ? 'Rewrote' : 'Would rewrite'} ${rewritten} in ${changedFiles} files. ` +
      `${manual} left to do by hand.`
  );
  if (!write && changedFiles > 0) {
    console.log(
      'Nothing was written. Run again with --write to change the files.'
    );
  }
  if (write && changedFiles > 0) {
    console.log('Line numbers are those from before the change.');
  }
  if (manual > 0) console.log(`Guide: ${GUIDE}`);
  return 0;
};

// Only run when started as a program, not when imported by the tests.
if (
  process.argv[1] &&
  fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  process.exitCode = main(process.argv.slice(2));
}
