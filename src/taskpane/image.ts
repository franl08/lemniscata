/** Desenha a equação num PNG de fundo branco (um fundo transparente fica preto em alguns programas). */
import { latexToSvg } from '../math/svg.ts';

const EM = 40; // píxeis: nítida e sem ficar enorme quando colada
const MARGIN = 12;

export async function latexToPng(latex: string, display: boolean): Promise<Blob> {
  const { svg, width, height } = latexToSvg(latex, display, EM);
  const image = new Image();
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error('Não foi possível desenhar o SVG'));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
  const canvas = document.createElement('canvas');
  canvas.width = width + 2 * MARGIN;
  canvas.height = height + 2 * MARGIN;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, MARGIN, MARGIN, width, height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Sem imagem'))), 'image/png'),
  );
}
