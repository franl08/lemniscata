/**
 * Modo simples, para o Office 2016 e 2019: LaTeX, botões e pré-visualização, sem editor visual.
 * É compilado para JavaScript antigo (scripts/build-classic.mjs), porque pode correr no motor do IE11.
 */
// Todos os complementos para o IE11, antes de qualquer outro módulo (só os "detetados" não chegavam).
import 'core-js/stable';
import katex from 'katex';
import { convertLatex } from '../math/convert.ts';
import { insertEquation } from '../word/insert.ts';
import { GROUPS, type Key } from '../taskpane/palette.ts';

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const latex = byId<HTMLTextAreaElement>('latex');
const message = byId('message');
const preview = byId('preview');
const insertButton = byId<HTMLButtonElement>('insert');

const parseXml = (source: string): Element => new DOMParser().parseFromString(source, 'application/xml').documentElement;
const isDisplay = (): boolean => byId<HTMLInputElement>('mode-display').checked;

function show(text: string, kind?: 'error' | 'success'): void {
  message.textContent = text;
  message.className = kind ? `message ${kind}` : 'message';
}

/** No IE11 um erro inesperado perdia-se sem aviso: aqui passa a aparecer no painel. */
function convert(display: boolean): ReturnType<typeof convertLatex> {
  try {
    return convertLatex(latex.value, display, parseXml);
  } catch (error) {
    const e = error as Error & { stack?: string };
    return { ok: false, message: `Não foi possível converter esta fórmula. ${e.message} ${(e.stack || '').slice(0, 400)}` };
  }
}

function render(target: HTMLElement, source: string): void {
  try {
    katex.render(source, target, { displayMode: false, throwOnError: false });
  } catch {
    target.textContent = source;
  }
}

let timer: number | undefined;
function changed(): void {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (!latex.value.trim()) {
      preview.textContent = '';
      return show('');
    }
    render(preview, latex.value);
    const result = convert(isDisplay());
    show(result.ok ? '' : result.message, result.ok ? undefined : 'error');
  }, 400);
}
latex.addEventListener('input', changed);
latex.addEventListener('keyup', changed); // o IE11 não emite "input" ao apagar

/** Insere o modelo onde está o cursor e deixa-o na primeira caixa por preencher. */
function press(key: Key): void {
  const template = key.insert!.replace(/#@/g, '');
  const first = template.indexOf('#?');
  const text = template.replace(/#\?/g, '').replace(/\\differentialD/g, 'd');
  const start = latex.selectionStart;
  const before = latex.value.slice(0, start);
  // "\pi" seguido de uma letra seria outro comando.
  const gap = /\\[A-Za-z]+$/.test(before) && /^[A-Za-z]/.test(text) ? ' ' : '';
  latex.value = before + gap + text + latex.value.slice(latex.selectionEnd);
  const cursor = start + gap.length + (first < 0 ? text.length : first);
  latex.focus();
  latex.setSelectionRange(cursor, cursor);
  changed();
}

for (const group of GROUPS) {
  // Sem <details>, que o IE11 não tem: o título abre e fecha o grupo.
  const title = document.createElement('button');
  title.type = 'button';
  title.className = 'group-title';
  const keys = document.createElement('div');
  const setOpen = (open: boolean): void => {
    keys.style.display = open ? '' : 'none';
    title.textContent = `${open ? '▼' : '►'} ${group.title}`;
    title.setAttribute('aria-expanded', String(open));
  };
  setOpen(!!group.open);
  title.addEventListener('click', () => setOpen(keys.style.display === 'none'));
  for (const key of group.keys) {
    if (!key.insert) continue; // juntar e apagar linhas só existe no editor visual
    const button = document.createElement('button');
    button.type = 'button';
    button.title = key.name;
    button.setAttribute('aria-label', key.name);
    if (key.face) render(button, key.face);
    else button.textContent = key.name;
    button.addEventListener('click', () => press(key));
    keys.appendChild(button);
  }
  byId('palette').appendChild(title);
  byId('palette').appendChild(keys);
}

let wordReady = false;
let busy = false;

function insert(): void {
  if (busy) return;
  window.clearTimeout(timer);
  const display = isDisplay();
  const result = convert(display);
  if (!result.ok) return show(result.message, 'error');
  if (!wordReady) return show('A inserção só funciona dentro do Word.', 'error');

  busy = true;
  insertButton.disabled = true;
  const done = (): void => {
    busy = false;
    insertButton.disabled = false;
  };
  insertEquation(result.omml, display).then(
    () => {
      done();
      if (byId<HTMLInputElement>('clear-after').checked) {
        latex.value = '';
        preview.textContent = '';
      }
      show('Equação inserida.', 'success');
    },
    (error: { code?: string }) => {
      done();
      const code = error.code ? ` (${error.code})` : '';
      show(`O Word não aceitou a inserção${code}. Clique no texto do documento e tente de novo.`, 'error');
    },
  );
}

insertButton.addEventListener('click', insert);
byId('clear').addEventListener('click', () => {
  latex.value = '';
  preview.textContent = '';
  show('');
  latex.focus();
});
document.addEventListener('keydown', (event) => {
  if ((event.key === 'Enter' || event.keyCode === 13) && event.ctrlKey) {
    event.preventDefault();
    insert();
  }
});

// Quem veio para aqui por escolha, e tem um motor recente, pode voltar.
if ('customElements' in window && 'noModule' in document.createElement('script')) {
  const link = byId<HTMLAnchorElement>('full-mode');
  link.style.display = '';
  link.addEventListener('click', (event) => {
    event.preventDefault();
    try {
      localStorage.removeItem('modo');
    } catch {
      /* nada guardado */
    }
    location.href = `taskpane.html${location.search}${location.hash}`;
  });
}

function notice(text: string): void {
  const element = byId('host-notice');
  element.textContent = text;
  element.style.display = '';
}

if (typeof Office === 'undefined') {
  notice('Não foi possível carregar o Office. Verifique a ligação à Internet e volte a abrir o painel.');
} else {
  void Office.onReady((info) => {
    if (info.host !== Office.HostType.Word) return notice('Abra este painel a partir do Word para poder inserir equações.');
    wordReady = true;
  });
}
