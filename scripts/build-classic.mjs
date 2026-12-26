/** Compila o modo simples num único ficheiro de JavaScript ES5 (Internet Explorer 11). */
import { cpSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rollup } from 'rollup';
import { babel } from '@rollup/plugin-babel';
import commonjs from '@rollup/plugin-commonjs';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';
import { parse } from 'acorn';

const path = (relative) => fileURLToPath(new URL(`../${relative}`, import.meta.url));
const extensions = ['.ts', '.mjs', '.js'];

const bundle = await rollup({
  input: path('src/classic/classico.ts'),
  plugins: [
    nodeResolve({ extensions, browser: true }),
    commonjs(),
    babel({
      babelrc: false,
      configFile: false,
      babelHelpers: 'bundled',
      extensions,
      exclude: /node_modules[\\/]core-js/,
      presets: [
        ['@babel/preset-env', { targets: 'ie 11', useBuiltIns: 'usage', corejs: '3', modules: false }],
        '@babel/preset-typescript',
      ],
    }),
    terser({ ecma: 5, ie8: false, safari10: true }),
  ],
  onwarn(warning, warn) {
    // Um import por resolver só rebentaria no computador de quem usa: falhar já.
    if (warning.code === 'UNRESOLVED_IMPORT' || warning.code === 'MISSING_GLOBAL_NAME') throw new Error(warning.message);
    if (warning.code !== 'CIRCULAR_DEPENDENCY' && warning.code !== 'THIS_IS_UNDEFINED') warn(warning);
  },
});
const file = path('dist/classico.js');
await bundle.write({ file, format: 'iife' });
await bundle.close();

// Se sobrar sintaxe moderna, o IE11 não corre nada: falhar aqui.
parse(readFileSync(file, 'utf8'), { ecmaVersion: 5 });

for (const name of ['classico.html', 'classico.css']) cpSync(path(`src/classic/${name}`), path(`dist/${name}`));
mkdirSync(path('dist/katex/fonts'), { recursive: true });
cpSync(path('node_modules/katex/dist/katex.min.css'), path('dist/katex/katex.min.css'));
for (const font of readdirSync(path('node_modules/katex/dist/fonts'))) {
  if (/\.woff2?$/.test(font)) cpSync(path(`node_modules/katex/dist/fonts/${font}`), path(`dist/katex/fonts/${font}`));
}
console.log('modo simples compilado (ES5)');
