/** Desenha os ícones do friso (só é preciso voltar a correr se o desenho mudar). */
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [16, 32, 64, 80]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">
    <rect width="32" height="32" rx="6" fill="#185abd"/>
    <path d="M5 17.5h3l3.2 7.5L16 8h11" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M18.5 15l8 9M26.5 15l-8 9" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`);
  await page.screenshot({ path: `public/assets/icon-${size}.png`, omitBackground: true });
}
await browser.close();
