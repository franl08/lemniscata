/** LaTeX → MathML (Temml) → OMML, com validação da fórmula (RF5). */
import temml from 'temml';
import { FormulaError, mathmlToOmmlBody, type XmlNode } from './mathml2omml.ts';

/** Transforma texto XML no elemento raiz (DOMParser no browser, xmldom nos testes). */
export type ParseXml = (source: string) => XmlNode;

export type Conversion = { ok: true; omml: string; mathml: string } | { ok: false; message: string };

/** Comandos próprios do MathLive que o Temml não conhece. */
export const MATHLIVE_MACROS: Record<string, string> = {
  '\\differentialD': '\\mathrm{d}',
  '\\capitalDifferentialD': '\\mathrm{D}',
  '\\exponentialE': '\\mathrm{e}',
  '\\imaginaryI': '\\mathrm{i}',
  '\\imaginaryJ': '\\mathrm{j}',
  '\\mleft': '\\left',
  '\\mright': '\\right',
  // O Temml trata "\\overset" sobre uma letra como expoente; "\\stackrel" põe mesmo por cima.
  '\\overset': '\\stackrel{#1}{#2}',
};

/** Retira os delimitadores que costumam vir agarrados a LaTeX copiado de outro sítio. */
export function stripDelimiters(latex: string): string {
  let value = latex.trim();
  const pairs: RegExp[] = [
    /^\$\$([\s\S]*)\$\$$/,
    /^\$([\s\S]*)\$$/,
    /^\\\[([\s\S]*)\\\]$/,
    /^\\\(([\s\S]*)\\\)$/,
    /^\\begin\{(?:equation\*?|displaymath|math)\}([\s\S]*)\\end\{(?:equation\*?|displaymath|math)\}$/,
  ];
  for (const pair of pairs) {
    const match = value.match(pair);
    if (match) value = match[1].trim();
  }
  return value;
}

/** Há um "\\\\" fora de chavetas e de ambientes? O Word não tem onde pôr essa quebra de linha. */
function hasLooseLineBreak(source: string): boolean {
  let depth = 0;
  for (const [token] of source.matchAll(/\\begin\{[^}]*\}|\\end\{[^}]*\}|\\\\|\\.|\{|\}/g)) {
    if (token === '{' || token.startsWith('\\begin')) depth++;
    else if (token === '}' || token.startsWith('\\end')) depth--;
    else if (token === '\\\\' && depth === 0) return true;
  }
  return false;
}

function describeParseError(message: string): string {
  const detail = message.replace(/[\u0332\u0305]/g, '').split('\n')[0];
  const unknown = detail.match(/(?:Unsupported function name|Undefined control sequence):?\s*(\\[A-Za-z]+)/);
  if (unknown) return `O comando ${unknown[1]} não existe ou não é suportado.`;
  if (/Unexpected end of input|Expected '\}'|Expected '\\right'|Expected group|Expected & or/i.test(message)) {
    return 'A fórmula está incompleta: falta fechar uma chaveta, um parêntese ou um ambiente.';
  }
  if (/Double (super|sub)script/i.test(message)) return 'Há dois expoentes ou dois índices seguidos; agrupe-os com chavetas.';
  return `A fórmula tem um erro de sintaxe. Detalhe: ${detail}`;
}

/** O LaTeX tal como é convertido: sem delimitadores e sem as particularidades do MathLive. */
export function normalizeLatex(latex: string): string {
  // O MathLive reescreve "\middle|" como "\middle{|}", que o Temml não aceita.
  return stripDelimiters(latex).replace(/\\middle\{(\\[A-Za-z]+|\\.|[^{}\\])\}/g, '\\middle$1 ');
}

export function convertLatex(latex: string, display: boolean, parseXml: ParseXml): Conversion {
  const source = normalizeLatex(latex);
  const fail = (message: string): Conversion => ({ ok: false, message });

  if (!source) return fail('Escreva uma fórmula.');
  if (/\\placeholder/.test(source)) return fail('Há caixas por preencher na fórmula.');
  // Em LaTeX, "%" inicia um comentário: o resto da linha desapareceria sem aviso.
  if (/(^|[^\\])(\\\\)*%/.test(source)) return fail('Para escrever o símbolo de percentagem use \\%.');

  if (/\\tag\b/.test(source)) return fail('A numeração de equações (\\tag) não é suportada; numere no Word.');
  // Construções que se perderiam ou sairiam erradas sem aviso.
  if (/\\hline|\\hdashline|\\begin\{d?array\}\s*\{[^}]*[|:]/.test(source)) {
    return fail('As linhas dentro de matrizes (| ou \\hline) não são suportadas.');
  }
  if (/\\(ce|pu)\b/.test(source)) return fail('A notação química (\\ce, \\pu) não é suportada.');
  if (hasLooseLineBreak(source)) return fail('Para várias linhas use \\begin{aligned} … \\end{aligned}.');

  let mathml: string;
  try {
    mathml = temml.renderToString(source, {
      displayMode: display,
      throwOnError: true,
      xml: true,
      macros: { ...MATHLIVE_MACROS },
    });
  } catch (error) {
    return fail(describeParseError(error instanceof Error ? error.message : String(error)));
  }

  try {
    const body = mathmlToOmmlBody(parseXml(mathml));
    if (!body) return fail('A fórmula não tem nada para inserir.');
    return { ok: true, omml: `<m:oMath>${body}</m:oMath>`, mathml };
  } catch (error) {
    if (error instanceof FormulaError) return fail(error.message);
    console.error(error);
    return fail('Não foi possível converter esta fórmula.');
  }
}
