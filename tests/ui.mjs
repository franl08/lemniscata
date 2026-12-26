/**
 * Teste do painel num browser, com um Word simulado. Precisa do Playwright e de um `npm run build` feito.
 *   node tests/ui.mjs
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { convertLatex } from '../src/math/convert.ts';
import { buildPackage } from '../src/word/ooxml.ts';
import { FORMULAS } from './formulas.mjs';
import { parseXml } from './helpers.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');

// Substitui o office.js: guarda as chamadas em window.calls.
const OFFICE_MOCK = `
window.calls = [];
window.paragraphText = '';
const range = (where) => ({
  text: '',
  load() {},
  select() {},
  insertOoxml(ooxml) { if (window.failInsert) window.pendingError = true; else calls.push({ where, ooxml }); return range(where); },
  paragraphs: { load() {}, items: [{ get text() { return window.paragraphText; }, insertParagraph: () => range('new-paragraph') }] },
});
window.Word = { run: async (fn) => fn({
  document: { getSelection: () => range('selection') },
  sync: async () => { if (window.pendingError) { window.pendingError = false; throw Object.assign(new Error('x'), { code: 'GeneralException' }); } },
}) };
window.Office = {
  HostType: { Word: 'Word' },
  context: { requirements: { isSetSupported: () => true } },
  onReady: async (cb) => cb({ host: 'Word' }),
};`;

const server = await preview({ preview: { port: 4173, strictPort: true } });
const base = 'http://localhost:4173/';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 340, height: 760 } });

const external = [];
const errors = [];
page.on('request', (request) => { if (!request.url().startsWith(base) && !request.url().startsWith('data:')) external.push(request.url()); });
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GeneralException') && !m.text().startsWith('Error: x')) errors.push(m.text()); });
page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
await page.route('https://appsforoffice.microsoft.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body: OFFICE_MOCK }));

const latex = page.locator('#latex');
const message = page.locator('#message');
const calls = () => page.evaluate(() => window.calls);
const visualValue = () => page.evaluate(() => document.getElementById('visual').getValue('latex-expanded'));
const insert = () => page.getByRole('button', { name: 'Inserir no documento' }).click();
const reset = async () => {
  await page.getByRole('button', { name: 'Limpar', exact: true }).click();
  await page.evaluate(() => { window.calls = []; });
};
let checks = 0;
const check = async (name, fn) => { await fn(); checks++; console.log('ok -', name); };

try {
  const started = Date.now();
  await page.goto(base + 'taskpane.html');
  await page.locator('#palette button').first().waitFor();
  console.log(`carregamento local: ${Date.now() - started} ms`);
  mkdirSync(new URL('out/', import.meta.url), { recursive: true });

  await check('o endereço base tem uma página e as suas ligações existem', async () => {
    const home = await browser.newPage();
    assert.equal((await home.goto(base)).status(), 200);
    const links = await home.$$eval('a', (all) => all.map((a) => a.href));
    for (const link of links.filter((l) => l.startsWith(base))) assert.equal((await fetch(link)).status, 200, link);
    await home.close();
  });

  await check('LaTeX escrito aparece no editor visual', async () => {
    await latex.fill(FORMULAS.resolvente);
    assert.match(await visualValue(), /\\frac/);
  });
  await page.screenshot({ path: 'tests/out/painel.png' });

  await check('um clique em qualquer ponto da caixa do editor ativa-o', async () => {
    for (const [fx, fy] of [[0.5, 0.5], [0.05, 0.1], [0.05, 0.9], [0.6, 0.9]]) {
      await reset();
      await page.waitForTimeout(200);
      await latex.click();
      const box = await page.locator('#visual').boundingBox(); // a altura depende do conteúdo
      await page.waitForTimeout(200);
      await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
      await page.waitForTimeout(200); // o editor recebe o foco um instante depois do clique
      await page.keyboard.type('k');
      await page.waitForTimeout(200); // o evento "input" do MathLive também é assíncrono
      assert.equal(await latex.inputValue(), 'k', `clique em ${fx},${fy}`);
    }
  });

  await check('o que se escreve no editor visual aparece em LaTeX', async () => {
    await reset();
    await page.locator('#visual').click();
    await page.waitForTimeout(200);
    await page.keyboard.type('a+1/2');
    await page.waitForTimeout(200);
    assert.match(await latex.inputValue(), /^a\+\\frac(12|\{1\}\{2\})$/);
  });

  await check('inserir em linha envia o pacote e limpa o editor', async () => {
    await reset();
    await latex.fill('x^2');
    await insert();
    const [call] = await calls();
    assert.equal(call.where, 'selection');
    assert.match(call.ooxml, /<m:sSup>/);
    assert.doesNotMatch(call.ooxml, /oMathPara/);
    assert.equal(await latex.inputValue(), '');
    assert.equal(await message.textContent(), 'Equação inserida.');
  });

  await check('em destaque com texto na linha usa um parágrafo novo', async () => {
    await reset();
    await page.evaluate(() => { window.paragraphText = 'Texto'; });
    await page.getByLabel('Em destaque').check();
    await latex.fill('y');
    await insert();
    const [call] = await calls();
    assert.equal(call.where, 'new-paragraph');
    assert.match(call.ooxml, /oMathPara/);
    await page.getByLabel('Em linha').check();
    await page.evaluate(() => { window.paragraphText = ''; });
  });

  await check('com erros avisa e não insere', async () => {
    for (const bad of ['', '\\frac{1}{', '\\naoexiste', 'x^{}', '50%']) {
      await reset();
      await latex.fill(bad);
      await insert();
      assert.equal((await calls()).length, 0, bad);
      assert.match(await message.getAttribute('class'), /error/, bad);
      assert.equal(await latex.inputValue(), bad);
    }
  });

  await check('se o Word recusar, avisa e mantém a fórmula', async () => {
    await reset();
    await page.evaluate(() => { window.failInsert = true; });
    await latex.fill('z');
    await insert();
    assert.match(await message.textContent(), /GeneralException/);
    assert.equal(await latex.inputValue(), 'z');
    await page.evaluate(() => { window.failInsert = false; });
  });

  await check('Ctrl+Enter insere', async () => {
    await reset();
    await latex.fill('w');
    await latex.press('Control+Enter');
    await page.waitForFunction(() => window.calls.length === 1);
  });

  await check('as fórmulas continuam válidas depois de passarem pelo editor visual', async () => {
    const broken = [];
    for (const [name, source] of Object.entries(FORMULAS)) {
      await reset();
      await latex.fill(source);
      const rewritten = await visualValue();
      const result = convertLatex(rewritten, true, parseXml);
      if (!result.ok) broken.push({ name, rewritten, erro: result.message });
    }
    assert.deepEqual(broken, []);
  });

  await check('o browser gera exatamente o mesmo XML que foi validado em Node', async () => {
    for (const display of [false, true]) {
      await page.getByLabel(display ? 'Em destaque' : 'Em linha').check();
      for (const [name, source] of Object.entries(FORMULAS)) {
        await reset();
        await latex.fill(source);
        await insert();
        await page.waitForFunction(() => window.calls.length === 1);
        const expected = buildPackage(convertLatex(source, display, parseXml).omml, { display, trailingSpace: !display });
        assert.equal((await calls())[0].ooxml, expected, name);
      }
    }
    await page.getByLabel('Em linha').check();
  });

  await check('cada botão da paleta produz uma fórmula válida depois de preenchido', async () => {
    const summaries = page.locator('#palette summary');
    for (let i = 1; i < (await summaries.count()); i++) await summaries.nth(i).click();
    const broken = [];
    const buttons = page.locator('#palette button');
    const total = await buttons.count();
    for (let i = 0; i < total; i++) {
      const name = await buttons.nth(i).getAttribute('aria-label');
      if (/Juntar|Apagar/.test(name)) continue;
      await reset();
      // "Expoente" e "Índice" aplicam-se ao que já está escrito.
      if (name === 'Expoente' || name === 'Índice') { await page.locator('#visual').click(); await page.waitForTimeout(200); await page.keyboard.type('x'); }
      await buttons.nth(i).click();
      for (let n = 0; n < 12; n++) {
        if (!(await visualValue()).includes('placeholder')) break;
        await page.keyboard.type('a');
        if ((await visualValue()).includes('placeholder')) await page.keyboard.press('Tab');
      }
      await page.waitForTimeout(200);
      const value = await latex.inputValue();
      const result = convertLatex(value, true, parseXml);
      if (!result.ok) broken.push({ name, value, erro: result.message });
    }
    assert.deepEqual(broken, []);
  });

  await check('juntar e apagar linhas e colunas de uma matriz', async () => {
    await reset();
    await latex.fill('\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}');
    await page.locator('#visual').focus();
    await page.evaluate(() => { const m = document.getElementById('visual'); m.position = 2; });
    const rows = async () => (await latex.inputValue()).split('\\\\').length;
    await page.getByRole('button', { name: 'Juntar linha' }).click();
    assert.equal(await rows(), 3);
    await page.getByRole('button', { name: 'Apagar linha' }).click();
    assert.equal(await rows(), 2);
  });

  await check('o teclado virtual abre sem tapar o botão de inserir, e não há menu por traduzir', async () => {
    await reset();
    assert.equal(await page.locator('#visual [part=menu-toggle]').isVisible(), false);
    await page.locator('#visual [part=virtual-keyboard-toggle]').click();
    await page.waitForFunction(() => parseFloat(document.body.style.paddingBottom) > 100);
    await page.locator('#insert').scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const button = await page.locator('#insert').boundingBox();
    const keyboardTop = await page.evaluate(() => window.innerHeight - window.mathVirtualKeyboard.boundingRect.height);
    assert.ok(button.y + button.height <= keyboardTop, `${button.y + button.height} > ${keyboardTop}`);
    await page.evaluate(() => window.mathVirtualKeyboard.hide());
    await page.evaluate(() => window.scrollTo(0, 0));
  });

  await check('copiar como imagem põe um PNG na área de transferência', async () => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const copy = page.getByRole('button', { name: 'Copiar como imagem' });
    const readClipboard = () => page.evaluate(async () => {
      const [item] = await navigator.clipboard.read();
      const bitmap = await createImageBitmap(await item.getType('image/png'));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext('2d');
      context.drawImage(bitmap, 0, 0);
      const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      let dark = 0;
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i] < 128) dark++;
      return { width: bitmap.width, height: bitmap.height, corner: [...pixels.slice(0, 4)], dark };
    });
    for (const [name, source] of Object.entries(FORMULAS)) {
      await reset();
      await latex.fill(source);
      await copy.click();
      await page.locator('#message.success').waitFor();
      const image = await readClipboard();
      assert.deepEqual(image.corner, [255, 255, 255, 255], name);
      assert.ok(image.dark > 50, `${name}: imagem em branco`);
    }
    // As letras acentuadas não podem abrir espaços no meio da palavra.
    const widths = [];
    for (const word of ['area', 'área']) {
      await reset();
      await latex.fill(`\\text{${word}}`);
      await copy.click();
      await page.locator('#message.success').waitFor();
      widths.push((await readClipboard()).width);
    }
    assert.ok(Math.abs(widths[0] - widths[1]) <= 6, `larguras ${widths}`);
    await reset();
    await latex.fill('\\frac{1}{');
    await copy.click();
    assert.match(await message.getAttribute('class'), /error/);
  });

  await check('se não der para copiar, mostra a imagem para guardar', async () => {
    await reset();
    await page.evaluate(() => { navigator.clipboard.write = async () => { throw new DOMException('não', 'NotAllowedError'); }; });
    await latex.fill(FORMULAS.resolvente);
    await page.getByRole('button', { name: 'Copiar como imagem' }).click();
    await page.locator('#image-fallback').waitFor();
    assert.ok(await page.locator('#image-preview').evaluate((i) => i.naturalWidth > 100));
    assert.match(await page.locator('#image-download').getAttribute('href'), /^data:image\/png/);
    await latex.fill('x');
    assert.equal(await page.locator('#image-fallback').isVisible(), false);
  });

  await check('modo simples: escolhe-se, insere o mesmo XML e volta-se atrás', async () => {
    await reset();
    await page.getByRole('button', { name: 'Usar o modo simples' }).click();
    await page.waitForURL('**/classico.html*');
    await page.locator('#palette button').first().waitFor();
    for (const [name, source] of Object.entries(FORMULAS)) {
      await page.evaluate(() => { window.calls = []; });
      await latex.fill(source);
      await insert();
      await page.waitForFunction(() => window.calls.length === 1);
      const expected = buildPackage(convertLatex(source, false, parseXml).omml, { display: false, trailingSpace: true });
      assert.equal((await calls())[0].ooxml, expected, name);
    }
    assert.equal(await page.getByRole('button', { name: 'alpha', exact: true }).isVisible(), false);
    await page.getByRole('button', { name: 'Letras gregas' }).click();
    assert.equal(await page.getByRole('button', { name: 'alpha', exact: true }).isVisible(), true);
    await latex.fill('');
    await page.getByRole('button', { name: 'Fração' }).click();
    await page.keyboard.type('a');
    assert.equal(await latex.inputValue(), '\\frac{a}{}');
    await page.locator('#preview .katex').waitFor(); // a pré-visualização espera um instante
    await page.evaluate(() => { window.calls = []; });
    await insert();
    assert.equal((await calls()).length, 0);
    assert.match(await message.textContent(), /por preencher/);
    // A escolha fica guardada até se voltar ao editor visual.
    await page.goto(base + 'taskpane.html');
    await page.waitForURL('**/classico.html*');
    await page.getByRole('link', { name: 'Usar o editor visual' }).click();
    await page.waitForURL('**/taskpane.html*');
    await page.locator('#palette button').first().waitFor();
  });

  await check('o painel só contacta o seu próprio endereço e o office.js', async () => {
    assert.deepEqual([...new Set(external)], ['https://appsforoffice.microsoft.com/lib/1/hosted/office.js']);
  });
  await check('sem erros no browser', async () => assert.deepEqual(errors, []));

  await reset();
  await latex.fill(FORMULAS.matriz3x3);
  await page.locator('#palette summary').nth(1).click();
  await page.locator('#palette summary').nth(2).click();
  await page.screenshot({ path: 'tests/out/painel-matriz.png' });
  console.log(`${checks} verificações passaram`);
} finally {
  await browser.close();
  await server.close();
}
