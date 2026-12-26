/** Botões de inserção rápida no editor visual (RF2). "#?" é uma caixa por preencher. */

export interface Key {
  /** Nome para a dica e para leitores de ecrã. */
  name: string;
  /** LaTeX a inserir. */
  insert?: string;
  /** Comando do editor, para as linhas e colunas das matrizes. */
  command?: 'addRowAfter' | 'addColumnAfter' | 'removeRow' | 'removeColumn';
  /** LaTeX mostrado no botão; se faltar, mostra-se o nome. */
  face?: string;
}

const matrix = (env: string, rows: number, columns: number): string => {
  const row = Array(columns).fill('#?').join(' & ');
  return `\\begin{${env}} ${Array(rows).fill(row).join(' \\\\ ')} \\end{${env}}`;
};

const box = '\\square';
const greek = (names: string): Key[] =>
  names.split(' ').map((n) => ({ name: n, insert: `\\${n}`, face: `\\${n}` }));

export const GROUPS: { title: string; words?: boolean; open?: boolean; keys: Key[] }[] = [
  {
    title: 'Estruturas',
    open: true,
    keys: [
      { name: 'Fração', insert: '\\frac{#?}{#?}', face: `\\frac{${box}}{${box}}` },
      { name: 'Raiz quadrada', insert: '\\sqrt{#?}', face: `\\sqrt{${box}}` },
      { name: 'Raiz de índice n', insert: '\\sqrt[#?]{#?}', face: `\\sqrt[n]{${box}}` },
      { name: 'Expoente', insert: '#@^{#?}', face: `x^{${box}}` },
      { name: 'Índice', insert: '#@_{#?}', face: `x_{${box}}` },
      { name: 'Parênteses', insert: '\\left( #? \\right)', face: `(${box})` },
      { name: 'Somatório', insert: '\\sum_{#?}^{#?} #?', face: '\\sum' },
      { name: 'Produto', insert: '\\prod_{#?}^{#?} #?', face: '\\prod' },
      { name: 'Integral', insert: '\\int #? \\,\\differentialD #?', face: '\\int' },
      { name: 'Integral definido', insert: '\\int_{#?}^{#?} #? \\,\\differentialD #?', face: '\\int_a^b' },
      { name: 'Limite', insert: '\\lim_{#? \\to #?} #?', face: '\\lim' },
      { name: 'Mais ou menos', insert: '\\pm', face: '\\pm' },
    ],
  },
  {
    title: 'Matrizes',
    words: true,
    keys: [
      { name: 'Matriz 2×2', insert: matrix('pmatrix', 2, 2) },
      { name: 'Matriz 3×3', insert: matrix('pmatrix', 3, 3) },
      { name: 'Matriz [ ] 3×3', insert: matrix('bmatrix', 3, 3) },
      { name: 'Determinante 3×3', insert: matrix('vmatrix', 3, 3) },
      { name: 'Sistema / casos', insert: matrix('cases', 2, 1) },
      { name: 'Juntar linha', command: 'addRowAfter' },
      { name: 'Juntar coluna', command: 'addColumnAfter' },
      { name: 'Apagar linha', command: 'removeRow' },
      { name: 'Apagar coluna', command: 'removeColumn' },
    ],
  },
  {
    title: 'Letras gregas',
    keys: greek(
      'alpha beta gamma delta varepsilon theta lambda mu pi rho sigma tau varphi chi psi omega ' +
        'Gamma Delta Theta Lambda Pi Sigma Phi Psi Omega',
    ),
  },
];
