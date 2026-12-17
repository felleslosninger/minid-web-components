import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

/**
 * This script writes the public CSS entrypoints copied into `dist` by Vite:
 *
 * - `designsystemet-tailwind.css`: the Tailwind theme of the "digdir" profile
 *   in `@digdir/digdir-design` combined with the extra Tailwind configuration
 *   in `extra-tailwind-config.css`
 * - `theme.css`: the Designsystemet theme of the same profile
 * - `styles.css`: the entrypoint that ties them together
 */
const run = () => {
  const __filename = fileURLToPath(import.meta.url);
  const projectRoot = path.resolve(path.dirname(__filename), '..');
  const publicDir = path.join(projectRoot, 'src/public');
  const tailwindThemeFile = fileURLToPath(
    import.meta.resolve('@digdir/digdir-design/digdir/theme/index.tailwind.css')
  );
  const designTokenThemeFile = fileURLToPath(
    import.meta.resolve('@digdir/digdir-design/digdir/theme')
  );
  const extraTailwindConfigFile = path.join(
    projectRoot,
    'src/styles/extra-tailwind-config.css'
  );
  const tailwindDestination = path.join(
    publicDir,
    'designsystemet-tailwind.css'
  );
  const themeDestination = path.join(publicDir, 'theme.css');
  const stylesDestination = path.join(publicDir, 'styles.css');

  const themeContent = fs.readFileSync(tailwindThemeFile, 'utf-8');
  const designTokenThemeContent = fs.readFileSync(
    designTokenThemeFile,
    'utf-8'
  );
  const extraContent = fs.readFileSync(extraTailwindConfigFile, 'utf-8');
  const stylesContent = [
    '@layer theme, base, ds.theme, ds.base, ds.components, dd, components, utilities;',
    "@import './designsystemet-tailwind.css';",
    "@import './theme.css' layer(ds.theme);",
    "@import '@digdir/digdir-design/digdir/css';",
    "@import './index.css' layer(ds.base);",
    '',
  ].join('\n');

  fs.writeFileSync(
    tailwindDestination,
    themeContent.trimEnd() + '\n' + extraContent,
    'utf-8'
  );
  fs.writeFileSync(themeDestination, designTokenThemeContent, 'utf-8');
  fs.writeFileSync(stylesDestination, stylesContent, 'utf-8');
  console.log('Tailwind theme generated successfully at:', tailwindDestination);
  console.log('Digdir theme copied successfully at:', themeDestination);
  console.log(
    'Styles entrypoint generated successfully at:',
    stylesDestination
  );
};

run();
