/** Gera o manifesto e os instaladores para Windows com o endereço onde a página fica publicada (BASE_URL). */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// Identificador do suplemento: não mudar, ou o Word passa a vê-lo como outro suplemento.
const ID = 'de0dcf37-de59-4fad-b9cf-0ffc0563c747';

const base = (process.env.BASE_URL || 'https://localhost:3000').replace(/\/*$/, '/');
if (!base.startsWith('https://')) throw new Error('BASE_URL tem de começar por https://');

const root = new URL('..', import.meta.url);
mkdirSync(new URL('dist/', root), { recursive: true });

function generate(template, output) {
  const text = readFileSync(new URL(`manifest/${template}`, root), 'utf8')
    .replaceAll('{{ID}}', ID)
    .replaceAll('{{BASE_URL}}', base);
  // Os ficheiros .cmd precisam de fins de linha do Windows.
  writeFileSync(new URL(`dist/${output}`, root), output.endsWith('.cmd') ? text.replace(/\r?\n/g, '\r\n') : text);
}

generate('manifest.template.xml', 'manifest.xml');
generate('instalar.template.cmd', 'instalar-equacoes.cmd');
generate('desinstalar.template.cmd', 'desinstalar-equacoes.cmd');
console.log('manifesto e instaladores gerados para ' + base);
