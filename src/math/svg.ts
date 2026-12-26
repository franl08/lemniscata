/** LaTeX → SVG só com traçados (MathJax), para copiar a equação como imagem. */
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { browserAdaptor } from 'mathjax-full/js/adaptors/browserAdaptor.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { MATHLIVE_MACROS, normalizeLatex } from './convert.ts';

// As letras que o MathJax não tem (á, ç, õ…) vêm de um tipo de letra do sistema, e só o browser lhes
// sabe a largura; sem a medir ficavam com espaços a mais. Em Node (testes) basta uma estimativa.
const inBrowser = typeof document !== 'undefined';
const adaptor = inBrowser ? browserAdaptor() : liteAdaptor();
RegisterHTMLHandler(adaptor as never);

const macros = Object.fromEntries(
  Object.entries(MATHLIVE_MACROS)
    .filter(([name]) => name !== '\\overset') // no MathJax o \overset já funciona
    .map(([name, value]) => [name.slice(1), value]),
);

const page = mathjax.document(inBrowser ? document : '', {
  InputJax: new TeX({
    // Sem estes dois, um erro aparecia desenhado na imagem em vez de ser avisado.
    packages: AllPackages.filter((name) => name !== 'noerrors' && name !== 'noundefined'),
    macros,
    formatError: (_jax: unknown, error: Error) => {
      throw error;
    },
  }),
  OutputJax: new SVG({ fontCache: 'none' }),
});

export interface Drawing {
  svg: string;
  width: number;
  height: number;
}

/** `em` é o tamanho da letra em píxeis: a imagem fica com o tamanho correspondente. */
export function latexToSvg(latex: string, display: boolean, em: number): Drawing {
  const container = page.convert(normalizeLatex(latex), { display });
  const node = adaptor.firstChild(container as never) as never;
  // Como imagem, o SVG tem de ser XML válido, e o outerHTML do browser nem sempre é.
  const svg = inBrowser ? new XMLSerializer().serializeToString(node) : adaptor.outerHTML(node);
  // O viewBox do MathJax vem em milésimos de "em".
  const box = svg.match(/viewBox="(\S+) (\S+) (\S+) (\S+)"/);
  if (!box) throw new Error('SVG sem viewBox');
  const width = Math.ceil((Number(box[3]) / 1000) * em);
  const height = Math.ceil((Number(box[4]) / 1000) * em);
  const sized = svg
    .replace(/ width="[^"]*"/, ` width="${width}"`)
    .replace(/ height="[^"]*"/, ` height="${height}"`)
    .replace('<svg ', '<svg color="black" ');
  return { svg: sized, width, height };
}
