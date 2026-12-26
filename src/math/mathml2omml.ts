/**
 * Conversor de MathML (tal como o Temml o produz) para OMML, o formato das equações do Word.
 * Não depende do DOM do browser nem do Office.js, para poder ser testado em Node.
 */

/** O mínimo de um nó XML que o conversor usa (serve o DOM do browser e o @xmldom/xmldom). */
export interface XmlNode {
  nodeType: number;
  localName?: string | null;
  textContent: string | null;
  childNodes: ArrayLike<XmlNode>;
  getAttribute?(name: string): string | null;
}

/** Erro cuja mensagem pode ser mostrada ao utilizador. */
export class FormulaError extends Error {}

type Style = '' | 'p' | 'nor';
type Piece = { text: string; style: Style } | { xml: string };

const NARY_INTEGRALS = '∫∬∭∮∯∰';
const NARY_OTHERS = '∑∏∐⋃⋂⋁⋀⨁⨂⨀⨄⨆';
const RELATIONS = new Set([
  '=', '<', '>', '≤', '≥', '≠', '≈', '≡', '∼', '≃', '≅', '∝', '→', '⇒', '⇔', '↦', '⟹', '⟺',
  '∈', '⊂', '⊆', '⩽', '⩾', '≪', '≫', ',', ';', '.', ')', ']', '}',
]);
const ADDITIVE = new Set(['+', '−', '±', '∓']);
const ACCENTS: Record<string, string> = {
  '→': '\u20D7', '←': '\u20D6', '↔': '\u20E1', 'ˆ': '\u0302', '^': '\u0302', '~': '\u0303', '˜': '\u0303',
  '‾': '\u0305', '˙': '\u0307', '¨': '\u0308', '\u20DB': '\u20DB', '˘': '\u0306', 'ˇ': '\u030C',
  'ˊ': '\u0301', '´': '\u0301', 'ˋ': '\u0300', '`': '\u0300', '˚': '\u030A', '∘': '\u030A',
};
const PRIMES = new Set(['′', '″', '‴', '⁗']);
const FUNCTION_APPLICATION = '\u2061';
const INVISIBLE = /[\u2061-\u2064]/g;

// ───────────────────────── leitura do MathML ─────────────────────────

const elements = (node: XmlNode): XmlNode[] => Array.from(node.childNodes).filter((c) => c.nodeType === 1);
const tag = (node: XmlNode | undefined): string => node?.localName ?? '';
const attr = (node: XmlNode, name: string): string => node.getAttribute?.(name) ?? '';
const text = (node: XmlNode): string => node.textContent ?? '';

const isFence = (node: XmlNode | undefined): boolean => !!node && tag(node) === 'mo' && attr(node, 'fence') === 'true';

function isFenceGroup(node: XmlNode): boolean {
  if (tag(node) !== 'mrow') return false;
  const kids = elements(node);
  return kids.length >= 2 && isFence(kids[0]) && isFence(kids[kids.length - 1]);
}

const isBoxed = (node: XmlNode): boolean => /border\s*:/.test(attr(node, 'style'));

/** Desfaz os <mrow> que só agrupam, para que somatórios e funções fiquem ao nível dos seus vizinhos. */
function flatten(nodes: XmlNode[]): XmlNode[] {
  return nodes.flatMap((node) => {
    const name = tag(node);
    const transparent = name === 'mrow' || name === 'mstyle' || name === 'mpadded' || name === 'semantics';
    if (transparent && !isFenceGroup(node) && !isBoxed(node)) return flatten(elements(node));
    return name === 'annotation' ? [] : [node];
  });
}

/** O operador grande (∑, ∫, …) de um nó, se o nó for um. */
function naryChar(node: XmlNode): string | null {
  const scripted = ['msub', 'msup', 'msubsup', 'munder', 'mover', 'munderover'].includes(tag(node));
  const base = scripted ? flatten([elements(node)[0]])[0] : node;
  if (!base || tag(base) !== 'mo') return null;
  const char = text(base).trim();
  return char.length === 1 && (NARY_INTEGRALS + NARY_OTHERS).includes(char) ? char : null;
}

function spaceEm(node: XmlNode): number {
  return tag(node) === 'mspace' ? parseFloat(attr(node, 'width')) || 0 : 0;
}

/** Espaços sem largura visível e operadores invisíveis, que não contam como elementos. */
const isNothing = (node: XmlNode): boolean =>
  (tag(node) === 'mspace' && spaceEm(node) < 0.15) || (tag(node) === 'mo' && text(node).replace(INVISIBLE, '') === '');

// ───────────────────────── escrita do OMML ─────────────────────────

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const FONT = '<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr>';

function runXml(value: string, style: Style): string {
  const props = style === 'p' ? '<m:rPr><m:sty m:val="p"/></m:rPr>' : style === 'nor' ? '<m:rPr><m:nor/></m:rPr>' : '';
  return `<m:r>${props}${FONT}<m:t xml:space="preserve">${escapeXml(value)}</m:t></m:r>`;
}

/** Junta texto seguido com o mesmo estilo numa só "run". */
function serialize(pieces: Piece[]): string {
  let out = '';
  let pending: { text: string; style: Style } | null = null;
  const close = () => {
    if (pending) out += runXml(pending.text, pending.style);
    pending = null;
  };
  for (const piece of pieces) {
    if ('xml' in piece) {
      close();
      out += piece.xml;
    } else if (pending && pending.style === piece.style) {
      pending.text += piece.text;
    } else {
      close();
      pending = { ...piece };
    }
  }
  close();
  return out;
}

const el = (name: string, content: string): string => `<m:${name}>${content}</m:${name}>`;
const val = (name: string, value: string): string => `<m:${name} m:val="${escapeXml(value)}"/>`;
const xml = (value: string): Piece => ({ xml: value });

// ───────────────────────── conversão ─────────────────────────

function convertSequence(nodes: XmlNode[]): Piece[] {
  const items = flatten(nodes);
  const out: Piece[] = [];
  let i = 0;
  while (i < items.length) {
    const step = convertAt(items, i);
    out.push(...step.pieces);
    i = step.next;
  }
  return out;
}

/** Converte o elemento na posição i, junto com o que lhe pertence (operando de ∑ ou de sin, etc.). */
function convertAt(items: XmlNode[], i: number): { pieces: Piece[]; next: number } {
  const node = items[i];

  const char = naryChar(node);
  if (char) return convertNary(node, char, items, i + 1);

  // Funções: o Temml marca-as com o carácter invisível "aplicação de função".
  let j = i + 1;
  while (j < items.length && tag(items[j]) === 'mspace') j++;
  if (items[j] && tag(items[j]) === 'mo' && text(items[j]) === FUNCTION_APPLICATION) {
    let k = j + 1;
    while (k < items.length && (tag(items[k]) === 'mspace' || isNothing(items[k]))) k++;
    const operand = items[k];
    const name = functionName(node);
    if (!operand || (tag(operand) === 'mo' && !naryChar(operand))) return { pieces: name, next: k };
    const step = convertAt(items, k);
    const pieces = step.pieces;
    let next = step.next;
    // "sin 2x": o número leva consigo as letras que se seguem.
    while (tag(operand) === 'mn' && next < items.length && ['mi', 'msup', 'msub'].includes(tag(items[next])) && !naryChar(items[next])) {
      const more = convertAt(items, next);
      pieces.push(...more.pieces);
      next = more.next;
    }
    return { pieces: [xml(el('func', el('fName', serialize(name)) + el('e', serialize(pieces))))], next };
  }

  // Pré-índices, como em {}_6^{14}C: a base está vazia e aplica-se ao elemento seguinte.
  if (['msub', 'msup', 'msubsup'].includes(tag(node))) {
    const [base, first, second] = elements(node);
    if (flatten([base]).length === 0 && items[i + 1]) {
      const sub = tag(node) === 'msup' ? '' : argument(first);
      const sup = tag(node) === 'msup' ? argument(first) : tag(node) === 'msubsup' ? argument(second) : '';
      const step = convertAt(items, i + 1);
      const blank = runXml('\u200B', '');
      return {
        pieces: [xml(el('sPre', el('sub', sub || blank) + el('sup', sup || blank) + el('e', serialize(step.pieces))))],
        next: step.next,
      };
    }
  }

  return { pieces: convertNode(node), next: i + 1 };
}

/** O Word põe o índice de "lim", "max", etc. por baixo do nome, também em linha. */
function functionName(node: XmlNode): Piece[] {
  if (tag(node) === 'msub') {
    const [base, sub] = elements(node);
    if (/^(lim|max|min|sup|inf|lim sup|lim inf)$/.test(text(base))) {
      return [xml(el('limLow', el('e', argument(base)) + el('lim', argument(sub))))];
    }
  }
  return convertNode(node);
}

const isDifferential = (items: XmlNode[], i: number): boolean =>
  tag(items[i]) === 'mi' && /^[dⅆ]$/.test(text(items[i])) && ['mi', 'msup', 'msub'].includes(tag(items[i + 1]));

const stopsOperand = (node: XmlNode): boolean =>
  (tag(node) === 'mo' && RELATIONS.has(text(node))) || tag(node) === 'mtext' || spaceEm(node) >= 0.9;

function convertNary(node: XmlNode, char: string, items: XmlNode[], start: number): { pieces: Piece[]; next: number } {
  const name = tag(node);
  const kids = elements(node);
  const [, first, second] = kids;
  const sub = name === 'msub' || name === 'munder' || name === 'msubsup' || name === 'munderover' ? first : undefined;
  const sup = name === 'msup' || name === 'mover' ? first : name === 'msubsup' || name === 'munderover' ? second : undefined;
  const limits = name === 'munder' || name === 'mover' || name === 'munderover';

  // Até onde vai o operando: num integral, até ao "dx"; nos restantes, até uma relação ou soma.
  const integral = NARY_INTEGRALS.includes(char);
  let hasDifferential = false;
  if (integral) {
    for (let k = start; k < items.length && !stopsOperand(items[k]); k++) {
      if (isDifferential(items, k) || naryChar(items[k])) hasDifferential = true;
    }
  }
  const operand: Piece[] = [];
  let i = start;
  while (i < items.length && !stopsOperand(items[i])) {
    if (integral && isDifferential(items, i)) {
      const d = convertAt(items, i);
      const variable = convertAt(items, d.next);
      operand.push(...d.pieces, ...variable.pieces);
      i = variable.next;
      break;
    }
    const additive = tag(items[i]) === 'mo' && ADDITIVE.has(text(items[i]));
    if (additive && !hasDifferential && operand.length > 0) break;
    const step = convertAt(items, i);
    operand.push(...step.pieces);
    i = step.next;
  }

  const properties =
    val('chr', char) +
    val('limLoc', limits ? 'undOvr' : 'subSup') +
    val('subHide', sub ? 'off' : 'on') +
    val('supHide', sup ? 'off' : 'on');
  const body = serialize(operand) || runXml('\u200B', '');
  const result = el(
    'nary',
    el('naryPr', properties) + el('sub', sub ? argument(sub) : '') + el('sup', sup ? argument(sup) : '') + el('e', body),
  );
  return { pieces: [xml(result)], next: i };
}

/** Converte um argumento obrigatório (numerador, índice, …) e rejeita-o se estiver vazio. */
function argument(node: XmlNode): string {
  const result = serialize(trimSpaces(convertSequence([node])));
  if (!result) throw new FormulaError('Há uma fração, raiz, índice ou expoente por preencher.');
  return result;
}

function trimSpaces(pieces: Piece[]): Piece[] {
  const blank = (p: Piece | undefined) => !!p && 'text' in p && p.style === '' && /^[\u2003\u2005\u2009]*$/.test(p.text);
  const copy = [...pieces];
  while (blank(copy[0])) copy.shift();
  while (blank(copy[copy.length - 1])) copy.pop();
  return copy;
}

function convertNode(node: XmlNode): Piece[] {
  const name = tag(node);
  const kids = elements(node);

  switch (name) {
    case 'math':
      return convertSequence(kids);
    case 'mrow':
      if (isFenceGroup(node)) return [xml(delimiters(kids))];
      if (isBoxed(node)) return [xml(el('borderBox', el('e', serialize(convertSequence(kids)))))];
      return convertSequence(kids);
    case 'mstyle':
    case 'mpadded':
    case 'semantics':
      return convertSequence(kids);
    case 'mi': {
      const value = text(node);
      const upright = attr(node, 'mathvariant') === 'normal' || Array.from(value).length > 1;
      return value ? [{ text: value, style: upright ? 'p' : '' }] : [];
    }
    case 'mn':
    case 'mo': {
      const value = text(node).replace(INVISIBLE, '');
      return value ? [{ text: value, style: '' }] : [];
    }
    case 'mtext':
    case 'ms':
      return text(node) ? [{ text: text(node), style: 'nor' }] : [];
    case 'mspace': {
      const width = spaceEm(node);
      if (width < 0.15) return [];
      if (width >= 0.9) return [{ text: '\u2003'.repeat(Math.round(width)), style: '' }];
      return [{ text: width >= 0.25 ? '\u2005' : '\u2009', style: '' }];
    }
    case 'mfrac': {
      const noBar = parseFloat(attr(node, 'linethickness')) === 0;
      const properties = noBar ? el('fPr', val('type', 'noBar')) : '';
      return [xml(el('f', properties + el('num', argument(kids[0])) + el('den', argument(kids[1]))))];
    }
    case 'msqrt': {
      const body = serialize(convertSequence(kids));
      if (!body) throw new FormulaError('Há uma raiz por preencher.');
      return [xml(el('rad', el('radPr', val('degHide', 'on')) + '<m:deg/>' + el('e', body)))];
    }
    case 'mroot':
      return [xml(el('rad', el('deg', argument(kids[1])) + el('e', argument(kids[0]))))];
    case 'msup': {
      const prime = flatten([kids[1]]);
      if (prime.length === 1 && PRIMES.has(text(prime[0]))) {
        return [...convertSequence([kids[0]]), { text: text(prime[0]), style: '' }];
      }
      return [xml(el('sSup', el('e', argument(kids[0])) + el('sup', argument(kids[1]))))];
    }
    case 'msub':
      return [xml(el('sSub', el('e', argument(kids[0])) + el('sub', argument(kids[1]))))];
    case 'msubsup':
      return [xml(el('sSubSup', el('e', argument(kids[0])) + el('sub', argument(kids[1])) + el('sup', argument(kids[2]))))];
    case 'mover':
      return over(node, kids[0], kids[1]);
    case 'munder':
      return under(node, kids[0], kids[1]);
    case 'munderover': {
      if (isStretchyArrow(kids[0])) {
        // kids[1] é a legenda de baixo e kids[2] a de cima.
        return [xml(el('limLow', el('e', arrow(kids[0], kids[2], 'top')) + el('lim', argument(kids[1]))))];
      }
      const lower = el('limLow', el('e', argument(kids[0])) + el('lim', argument(kids[1])));
      return [xml(el('limUpp', el('e', lower) + el('lim', argument(kids[2]))))];
    }
    case 'mtable':
      return [xml(matrix(node))];
    case 'menclose':
      return [xml(enclosure(node, kids))];
    case 'mphantom':
      return [xml(el('phant', el('phantPr', val('show', 'off')) + el('e', serialize(convertSequence(kids)))))];
    default:
      throw new FormulaError(`Esta construção não é suportada (${name}).`);
  }
}

function delimiters(kids: XmlNode[]): string {
  const open = text(kids[0]);
  const close = text(kids[kids.length - 1]);
  const groups: XmlNode[][] = [[]];
  let separator = '';
  for (const kid of kids.slice(1, -1)) {
    if (tag(kid) === 'mo' && attr(kid, 'form') === 'infix' && attr(kid, 'stretchy') === 'true') {
      separator = text(kid);
      groups.push([]);
    } else {
      groups[groups.length - 1].push(kid);
    }
  }
  const properties = val('begChr', open) + (separator ? val('sepChr', separator) : '') + val('endChr', close);
  return el('d', el('dPr', properties) + groups.map((g) => el('e', serialize(convertSequence(g)))).join(''));
}

const isStretchyArrow = (node: XmlNode): boolean => {
  const base = flatten([node])[0];
  return !!base && tag(base) === 'mo' && attr(base, 'stretchy') === 'true' && /^[→←↔⇒⇐⇔↦]$/.test(text(base));
};

/** O Temml usa um <mover>/<munder> com um <mspace> para dar largura mínima às setas. */
const isWidthPadding = (mark: XmlNode): boolean => tag(mark) === 'mspace';

function groupChar(char: string, base: XmlNode, position: 'top' | 'bot'): string {
  const properties = val('chr', char) + val('pos', position) + val('vertJc', position === 'top' ? 'bot' : 'top');
  return el('groupChr', el('groupChrPr', properties) + el('e', argument(base)));
}

/** Seta extensível com legenda: a legenda fica acima (position "top") ou abaixo da seta. */
function arrow(arrowNode: XmlNode, label: XmlNode, position: 'top' | 'bot'): string {
  const char = text(flatten([arrowNode])[0]);
  const properties = val('chr', char) + val('pos', position === 'top' ? 'bot' : 'top') + val('vertJc', position === 'top' ? 'bot' : 'top');
  return el('groupChr', el('groupChrPr', properties) + el('e', argument(label)));
}

function over(node: XmlNode, base: XmlNode, mark: XmlNode): Piece[] {
  if (isWidthPadding(mark)) return convertSequence([base]);
  if (isStretchyArrow(base)) return [xml(arrow(base, mark, 'top'))];
  const char = tag(mark) === 'mo' ? text(mark) : '';
  if (char === '⏞') return [xml(groupChar('⏞', base, 'top'))];
  if (char === '‾' && /tml-overline/.test(attr(node, 'class'))) {
    return [xml(el('bar', el('barPr', val('pos', 'top')) + el('e', argument(base))))];
  }
  if (ACCENTS[char]) return [xml(el('acc', el('accPr', val('chr', ACCENTS[char])) + el('e', argument(base))))];
  return [xml(el('limUpp', el('e', argument(base)) + el('lim', argument(mark))))];
}

function under(node: XmlNode, base: XmlNode, mark: XmlNode): Piece[] {
  if (isWidthPadding(mark)) return convertSequence([base]);
  if (isStretchyArrow(base)) return [xml(arrow(base, mark, 'bot'))];
  const char = tag(mark) === 'mo' ? text(mark) : '';
  if (char === '⏟') return [xml(groupChar('⏟', base, 'bot'))];
  if (/tml-underline/.test(attr(node, 'class'))) {
    return [xml(el('bar', el('barPr', val('pos', 'bot')) + el('e', argument(base))))];
  }
  return [xml(el('limLow', el('e', argument(base)) + el('lim', argument(mark))))];
}

/** Matrizes, casos, alinhamentos e índices empilhados. */
function matrix(node: XmlNode): string {
  // As colunas laterais que o Temml acrescenta para numerar equações (50% de largura cada) não interessam.
  const rows = elements(node).map((row) => elements(row).filter((cell) => !/width:\s*50%/.test(attr(cell, 'style'))));
  while (rows.length > 1 && rows[rows.length - 1].every((cell) => elements(cell).length === 0)) rows.pop();
  const columns = Math.max(1, ...rows.map((r) => r.length));

  const alignment = (column: number): string => {
    const cls = rows.map((r) => (r[column] ? attr(r[column], 'class') : '')).join(' ');
    return cls.includes('tml-left') ? 'left' : cls.includes('tml-right') ? 'right' : 'center';
  };
  const aligns = Array.from({ length: columns }, (_, c) => alignment(c));

  // Num alinhamento (direita seguida de esquerda) as colunas têm de ficar encostadas.
  const aligned = aligns[0] === 'right' && aligns[1] === 'left';
  const spacing = aligned ? val('cGpRule', '3') + val('cGp', '0') : '';
  const columnProps = aligns
    .map((a) => el('mc', el('mcPr', val('count', '1') + val('mcJc', a))))
    .join('');
  const properties = val('baseJc', 'center') + val('plcHide', 'on') + spacing + el('mcs', columnProps);

  const body = rows
    .map((row) => el('mr', aligns.map((_, c) => el('e', row[c] ? serialize(convertSequence(elements(row[c]))) : '')).join('')))
    .join('');
  return el('m', el('mPr', properties) + body);
}

function enclosure(node: XmlNode, kids: XmlNode[]): string {
  const notation = attr(node, 'notation').split(/\s+/);
  const box = notation.includes('box');
  const props =
    (box ? '' : ['hideTop', 'hideBot', 'hideLeft', 'hideRight'].map((n) => val(n, 'on')).join('')) +
    (notation.includes('horizontalstrike') ? val('strikeH', 'on') : '') +
    (notation.includes('verticalstrike') ? val('strikeV', 'on') : '') +
    (notation.includes('updiagonalstrike') ? val('strikeBLTR', 'on') : '') +
    (notation.includes('downdiagonalstrike') ? val('strikeTLBR', 'on') : '');
  return el('borderBox', el('borderBoxPr', props) + el('e', serialize(convertSequence(kids))));
}

/** Recebe o elemento <math> e devolve o conteúdo de um <m:oMath> (sem o próprio elemento). */
export function mathmlToOmmlBody(math: XmlNode): string {
  return serialize(convertSequence([math]));
}
