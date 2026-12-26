/** Gera dist/manifest.xml com o endereço onde a página vai ficar publicada (variável BASE_URL). */
import { readFileSync, writeFileSync } from 'node:fs';

// Identificador do suplemento: não mudar, ou o Word passa a vê-lo como outro suplemento.
const ID = 'de0dcf37-de59-4fad-b9cf-0ffc0563c747';

const base = (process.env.BASE_URL || 'https://localhost:3000').replace(/\/*$/, '/');
if (!base.startsWith('https://')) throw new Error('BASE_URL tem de começar por https://');

const root = new URL('..', import.meta.url);
const template = readFileSync(new URL('manifest/manifest.template.xml', root), 'utf8');
writeFileSync(new URL('dist/manifest.xml', root), template.replaceAll('{{ID}}', ID).replaceAll('{{BASE_URL}}', base));
console.log('manifest.xml gerado para ' + base);
