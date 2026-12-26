/** Inserção no documento, na posição do cursor (RF4). */
import { buildPackage } from './ooxml.ts';

export async function insertEquation(omml: string, display: boolean): Promise<void> {
  await Word.run(async (context) => {
    const selection = context.document.getSelection();
    // Só funções do WordApi 1.1, o único que o Office 2016 de volume tem.
    const paragraphs = selection.paragraphs;
    selection.load('text');
    paragraphs.load('text');
    await context.sync();
    const paragraph = paragraphs.items[0];

    const emptyParagraph = paragraph.text.trim() === '';
    const ooxml = buildPackage(omml, { display, trailingSpace: !display && emptyParagraph });

    let inserted: Word.Range;
    if (display && !emptyParagraph && selection.text === '') {
      // Em destaque e com texto na linha: a equação vai para um parágrafo novo, a seguir.
      inserted = paragraph.insertParagraph('', 'After').insertOoxml(ooxml, 'Replace');
    } else {
      inserted = selection.insertOoxml(ooxml, 'Replace');
    }
    inserted.select('End');
    await context.sync();
  });
}
