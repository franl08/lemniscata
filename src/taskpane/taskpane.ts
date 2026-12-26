import { MathfieldElement, convertLatexToMarkup } from 'mathlive';
import 'mathlive/fonts.css';
import 'mathlive/static.css';
import { convertLatex } from '../math/convert.ts';
import { insertEquation } from '../word/insert.ts';
import { GROUPS, type Key } from './palette.ts';

// Tudo é servido com a página: os tipos de letra vêm no CSS acima e não há sons.
MathfieldElement.fontsDirectory = null;
MathfieldElement.soundsDirectory = null;
MathfieldElement.locale = 'pt';
// O "pt" do MathLive é do Brasil; aqui ficam as dicas visíveis em português de Portugal.
MathfieldElement.strings = {
  pt: {
    'tooltip.undo': 'Anular',
    'tooltip.redo': 'Refazer',
    'tooltip.copy to clipboard': 'Copiar para a área de transferência',
    'tooltip.toggle virtual keyboard': 'Mostrar ou ocultar o teclado virtual',
  },
};

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const visual = $<MathfieldElement>('visual');
const latex = $<HTMLTextAreaElement>('latex');
const message = $('message');
const insertButton = $<HTMLButtonElement>('insert');
const clearAfter = $<HTMLInputElement>('clear-after');

const parseXml = (source: string): Element => new DOMParser().parseFromString(source, 'application/xml').documentElement;
const isDisplay = (): boolean => document.querySelector<HTMLInputElement>('input[name="mode"]:checked')!.value === 'display';

function show(text: string, kind: '' | 'error' | 'success' = ''): void {
  message.textContent = text;
  message.className = `message ${kind}`;
}

// O menu do MathLive está só parcialmente traduzido; a paleta cobre o que é preciso.
visual.menuItems = [];

// O teclado virtual não pode tapar os botões: dá-se espaço para percorrer o painel.
window.mathVirtualKeyboard.addEventListener('geometrychange', () => {
  document.body.style.paddingBottom = `${window.mathVirtualKeyboard.boundingRect.height}px`;
});

// ── Sincronização entre o editor visual e a caixa de LaTeX (RF3) ──
// A caixa de LaTeX é a referência: é o seu conteúdo que se valida e insere.

let validationTimer: number | undefined;
function scheduleValidation(): void {
  window.clearTimeout(validationTimer);
  validationTimer = window.setTimeout(() => {
    if (!latex.value.trim()) return show('');
    const result = convertLatex(latex.value, isDisplay(), parseXml);
    show(result.ok ? '' : result.message, result.ok ? '' : 'error');
  }, 500);
}

visual.addEventListener('input', () => {
  hideImage();
  latex.value = visual.getValue('latex-expanded');
  scheduleValidation();
});

latex.addEventListener('input', () => {
  hideImage();
  visual.setValue(latex.value, { silenceNotifications: true });
  scheduleValidation();
});

function hideImage(): void {
  $('image-fallback').hidden = true;
}

function clearEditors(): void {
  hideImage();
  window.clearTimeout(validationTimer);
  latex.value = '';
  visual.setValue('', { silenceNotifications: true });
}

// ── Paleta ──

function press(key: Key): void {
  visual.focus();
  if (key.command) visual.executeCommand(key.command);
  else visual.insert(key.insert!, { selectionMode: 'placeholder' });
  hideImage();
  latex.value = visual.getValue('latex-expanded');
  scheduleValidation();
}

for (const group of GROUPS) {
  const details = document.createElement('details');
  details.open = !!group.open;
  const summary = document.createElement('summary');
  summary.textContent = group.title;
  const keys = document.createElement('div');
  keys.className = group.words ? 'keys words' : 'keys';
  for (const key of group.keys) {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = key.name;
    button.setAttribute('aria-label', key.name);
    if (key.face) button.innerHTML = convertLatexToMarkup(key.face);
    else button.textContent = key.name;
    // Sem isto, o clique tira o cursor do editor antes de inserir.
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => press(key));
    keys.append(button);
  }
  details.append(summary, keys);
  $('palette').append(details);
}

$('simple-mode').addEventListener('click', () => {
  try {
    localStorage.setItem('modo', 'simples');
  } catch {
    /* sem armazenamento, muda só desta vez */
  }
  location.href = `classico.html${location.search}${location.hash}`;
});

// ── Inserir e limpar ──

let wordReady = false;
let busy = false;

async function insert(): Promise<void> {
  if (busy) return;
  window.clearTimeout(validationTimer);
  const display = isDisplay();
  const result = convertLatex(latex.value, display, parseXml);
  if (!result.ok) return show(result.message, 'error'); // RF5: com erros não se insere nada.
  if (!wordReady) return show('A inserção só funciona dentro do Word.', 'error');

  busy = true;
  insertButton.disabled = true;
  try {
    await insertEquation(result.omml, display);
    if (clearAfter.checked) clearEditors();
    show('Equação inserida.', 'success');
  } catch (error) {
    console.error(error);
    const code = (error as { code?: string }).code;
    show(`O Word não aceitou a inserção${code ? ` (${code})` : ''}. Clique no texto do documento e tente de novo.`, 'error');
  } finally {
    busy = false;
    insertButton.disabled = false;
  }
}

insertButton.addEventListener('click', () => void insert());
$('clear').addEventListener('click', () => {
  clearEditors();
  show('');
  visual.focus();
});
document.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.stopPropagation();
      void insert();
    }
  },
  { capture: true },
);

// ── Copiar como imagem ──

async function copyImage(): Promise<void> {
  window.clearTimeout(validationTimer);
  hideImage();
  const display = isDisplay();
  const source = latex.value;
  const result = convertLatex(source, display, parseXml);
  if (!result.ok) return show(result.message, 'error');

  show('A preparar a imagem…');
  // O desenho só é descarregado quando é preciso.
  const png = import('./image.ts').then((module) => module.latexToPng(source, display));
  try {
    // A área de transferência tem de ser pedida já, no próprio clique: a imagem segue como promessa.
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    show('Imagem copiada. Cole-a onde quiser.', 'success');
  } catch (error) {
    console.warn(error);
    try {
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        void png.then((blob) => reader.readAsDataURL(blob), reject);
      });
      $<HTMLImageElement>('image-preview').src = url;
      $<HTMLAnchorElement>('image-download').href = url;
      $('image-fallback').hidden = false;
      show('');
    } catch (failure) {
      console.error(failure);
      show('Não foi possível criar a imagem desta fórmula.', 'error');
    }
  }
}

$('copy-image').addEventListener('click', () => void copyImage());

// ── Office ──

function notice(text: string): void {
  const element = $('host-notice');
  element.textContent = text;
  element.hidden = false;
}

if (typeof Office === 'undefined') {
  notice('Não foi possível carregar o Office. Verifique a ligação à Internet e volte a abrir o painel.');
} else {
  void Office.onReady((info) => {
    if (info.host !== Office.HostType.Word) return notice('Abra este painel a partir do Word para poder inserir equações.');
    if (!Office.context.requirements.isSetSupported('WordApi', '1.1')) {
      return notice('Esta versão do Word é demasiado antiga para este suplemento.');
    }
    wordReady = true;
  });
}
