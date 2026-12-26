/** Gera tests/out/equacoes.docx com todas as fórmulas, usando o mesmo XML que o suplemento insere. */
import { mkdirSync, writeFileSync } from 'node:fs';
import JSZip from 'jszip';
import { convertLatex } from '../src/math/convert.ts';
import { buildPackage, paragraphXml } from '../src/word/ooxml.ts';
import { FORMULAS } from './formulas.mjs';
import { parseXml } from './helpers.mjs';

const body = [];
for (const [name, latex] of Object.entries(FORMULAS)) {
  for (const display of [true, false]) {
    const result = convertLatex(latex, display, parseXml);
    if (!result.ok) throw new Error(`${name}: ${result.message}`);
    body.push(`<w:p><w:r><w:t>${name} (${display ? 'destaque' : 'linha'}):</w:t></w:r></w:p>`);
    const paragraph = paragraphXml(result.omml, { display, trailingSpace: !display });
    body.push(display ? paragraph : paragraph.replace('<w:p>', '<w:p><w:r><w:t xml:space="preserve">Texto </w:t></w:r>'));
  }
}

// Aproveita o invólucro do pacote do suplemento para o XML do documento.
const shell = buildPackage('<m:oMath/>', { display: false });
const document = shell.match(/<w:document[\s\S]*<\/w:document>/)[0].replace(/<w:body>[\s\S]*<\/w:body>/, () => `<w:body>${body.join('')}</w:body>`);

const zip = new JSZip();
zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
zip.file('_rels/.rels', shell.match(/<Relationships[\s\S]*<\/Relationships>/)[0]);
zip.file('word/document.xml', document);
mkdirSync(new URL('out/', import.meta.url), { recursive: true });
writeFileSync(new URL('out/equacoes.docx', import.meta.url), await zip.generateAsync({ type: 'nodebuffer' }));
console.log('tests/out/equacoes.docx');
