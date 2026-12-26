import test from 'node:test';
import assert from 'node:assert/strict';
import { convertLatex, stripDelimiters } from '../src/math/convert.ts';
import { buildPackage } from '../src/word/ooxml.ts';
import { FORMULAS } from './formulas.mjs';
import { parseXml } from './helpers.mjs';

const r = String.raw;
const omml = (latex, display = true) => {
  const result = convertLatex(latex, display, parseXml);
  assert.ok(result.ok, `${latex}: ${result.message}`);
  return result.omml;
};
/** OMML sem o tipo de letra, para as asserções serem legíveis. */
const bare = (latex, display) => omml(latex, display).replace(/<w:rPr>.*?<\/w:rPr>| xml:space="preserve"/g, '');
const count = (haystack, needle) => haystack.split(needle).length - 1;

for (const [name, latex] of Object.entries(FORMULAS)) {
  for (const display of [true, false]) {
    test(`converte ${name} (${display ? 'destaque' : 'linha'}) em XML bem formado`, () => {
      parseXml(buildPackage(omml(latex, display), { display }));
    });
  }
}

test('fórmula resolvente: fração com ± e raiz no numerador', () => {
  assert.match(bare(FORMULAS.resolvente), /<m:f><m:num>.*±.*<m:rad>.*<\/m:rad><\/m:num><m:den>.*2a.*<\/m:den><\/m:f>/);
});

test('matriz 3×3: delimitadores que crescem à volta de 3 linhas por 3 colunas', () => {
  const xml = bare(FORMULAS.matriz3x3);
  assert.match(xml, /<m:d><m:dPr><m:begChr m:val="\("\/><m:endChr m:val="\)"\/><\/m:dPr><m:e><m:m>/);
  assert.equal(count(xml, '<m:mr>'), 3);
  assert.equal(count(xml, '<m:mc>'), 3);
});

test('integral definido: limites preenchidos e integrando até ao dx', () => {
  const xml = bare(FORMULAS.integralDefinido);
  const [, body] = xml.match(/<m:nary>(.*)<\/m:nary>/);
  assert.match(body, /<m:chr m:val="∫"\/><m:limLoc m:val="subSup"\/>/);
  assert.match(body, /<m:sub><m:r><m:t>0<\/m:t><\/m:r><\/m:sub><m:sup><m:r><m:t>1<\/m:t>/);
  assert.match(body, /<m:e><m:sSup>.*d<\/m:t><\/m:r><m:r><m:t>x<\/m:t><\/m:r><\/m:e>$/);
  assert.match(xml, /<\/m:nary><m:r><m:t>=<\/m:t><\/m:r><m:f>/);
});

test('somatório: operando dentro do ∑, limites por baixo e por cima só em destaque', () => {
  assert.match(bare(FORMULAS.somatorio), /<m:limLoc m:val="undOvr"\/>.*<m:e><m:f>.*<\/m:nary><m:r><m:t>=/);
  assert.match(bare(FORMULAS.somatorio, false), /<m:limLoc m:val="subSup"\/>/);
});

test('nenhum operador fica com o operando vazio', () => {
  for (const latex of Object.values(FORMULAS)) assert.doesNotMatch(omml(latex), /<m:e><\/m:e><\/m:nary>|<m:e\/><\/m:nary>/);
});

test('integrais aninhados', () => {
  const xml = bare(FORMULAS.integralDuplo);
  assert.equal(count(xml, '<m:nary>'), 2);
  assert.ok(xml.endsWith('</m:nary></m:oMath>'));
});

test('funções usam m:func, com o argumento certo', () => {
  assert.match(bare(r`\sin x`), /<m:func><m:fName>.*sin.*<\/m:fName><m:e><m:r><m:t>x<\/m:t><\/m:r><\/m:e><\/m:func>/);
  assert.match(bare(r`\cos 2x`), /<m:e><m:r><m:t>2x<\/m:t>/);
  assert.match(bare(FORMULAS.limite), /<m:func><m:fName><m:limLow>/);
});

test('seta com legendas: a de [ ] fica por baixo e a de { } por cima', () => {
  const xml = bare(r`\xleftarrow[g]{h}`);
  assert.match(xml, /^<m:oMath>.*<m:limLow><m:e><m:groupChr>.*<m:pos m:val="bot"\/>.*>h<\/m:t>.*<\/m:groupChr><\/m:e><m:lim><m:r><m:t>g</);
});

test('lim em linha mantém o índice por baixo', () => {
  assert.match(bare(FORMULAS.limite, false), /<m:fName><m:limLow>/);
});

test('overset põe por cima, e não em expoente', () => {
  assert.match(bare(r`\overset{a}{b}`), /^<m:oMath><m:limUpp><m:e><m:r><m:t>b<.*<m:lim><m:r><m:t>a</);
});

test('aligned e align dão duas colunas, sem as de numeração', () => {
  for (const env of ['aligned', 'align', 'align*']) {
    const xml = bare(`\\begin{${env}}a&=b\\\\c&=d\\end{${env}}`);
    assert.equal(count(xml, '<m:mc>'), 2, env);
  }
});

test('comandos do MathLive são reconhecidos', () => {
  omml(r`\exponentialE^{\imaginaryI\pi}+1=0`);
  omml(r`\mleft(x\mright)`);
  omml(r`\left(a\middle{|}b\right)`);
  omml(r`\left\{x\middle{\vert}x>0\right\}`);
});

test('delimitadores colados junto com o LaTeX são retirados', () => {
  for (const source of ['$x$', '$$x$$', r`\[x\]`, r`\(x\)`, r`\begin{equation}x\end{equation}`]) {
    assert.equal(stripDelimiters(source), 'x', source);
  }
});

test('caracteres especiais de XML são escapados', () => {
  assert.match(omml(FORMULAS.letras), /&lt;/);
  assert.match(omml(FORMULAS.letras), /&amp;/);
});

const INVALID = {
  vazia: '',
  soEspacos: '   ',
  chavetaAberta: r`\frac{1}{`,
  parentesesAberto: r`\left( x`,
  ambienteAberto: r`\begin{matrix}1`,
  chavetaAMais: 'x}',
  comandoInventado: r`\naoexiste{x}`,
  caixaPorPreencher: r`\frac{\placeholder{}}{2}`,
  numeradorVazio: r`\frac{}{2}`,
  expoenteVazio: 'x^{}',
  raizVazia: r`\sqrt{}`,
  doisExpoentes: 'x^2^3',
  percentagemSemBarra: '50%',
  quebraSolta: r`a\\b`,
  numeracao: r`x\tag{1}`,
  barraEmMatriz: r`\begin{array}{c|c}1&2\end{array}`,
  linhaHorizontal: r`\begin{array}{cc}\hline 1&2\end{array}`,
  quimica: r`\ce{H2O}`,
};
for (const [name, latex] of Object.entries(INVALID)) {
  test(`rejeita com mensagem: ${name}`, () => {
    const result = convertLatex(latex, true, parseXml);
    assert.equal(result.ok, false);
    assert.ok(result.message.length > 10);
  });
}

test('o pacote em linha e em destaque', () => {
  assert.match(buildPackage(omml('x'), { display: true }), /<m:oMathPara>/);
  assert.doesNotMatch(buildPackage(omml('x'), { display: false }), /oMathPara/);
});
