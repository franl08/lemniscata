/**
 * Serve dist/ para o teste no motor do Internet Explorer: troca o office.js por um Word simulado e
 * acrescenta o guião de testes (pagina.js). Os valores esperados são calculados em Node.
 */
import { readFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { convertLatex } from '../../src/math/convert.ts';
import { buildPackage } from '../../src/word/ooxml.ts';
import { FORMULAS } from '../formulas.mjs';
import { parseXml } from '../helpers.mjs';

const root = new URL('../../dist/', import.meta.url);
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', woff: 'font/woff', woff2: 'font/woff2', png: 'image/png' };

const cases = Object.entries(FORMULAS).flatMap(([name, latex]) =>
  [false, true].map((display) => ({
    name,
    latex,
    display,
    expected: buildPackage(convertLatex(latex, display, parseXml).omml, { display, trailingSpace: !display }),
  })),
);
const script = `window.CASOS = ${JSON.stringify(cases)};\n` + readFileSync(new URL('pagina.js', import.meta.url), 'utf8');

createServer((request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname.slice(1);
  if (path === 'registo') {
    console.log('[pagina]', decodeURIComponent(request.url.split('?')[1] ?? ''));
    return response.writeHead(204).end();
  }
  if (path === 'teste.js') return response.writeHead(200, { 'content-type': types.js }).end(script);
  const file = new URL(path, root);
  if (!path || !existsSync(file)) return response.writeHead(404).end();
  const type = types[path.split('.').pop()] ?? 'application/octet-stream';
  let body = readFileSync(file);
  if (path.endsWith('.html')) {
    body = body.toString().replace(/<script src="https:\/\/appsforoffice[^"]*"><\/script>/, '<script src="teste.js"></script>');
  }
  response.writeHead(200, { 'content-type': type }).end(body);
}).listen(8123, () => console.log('servidor pronto'));
