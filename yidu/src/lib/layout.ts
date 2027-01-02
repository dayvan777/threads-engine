/** Шматок тексту на аркуші. Початок відліку вгорі ліворуч, одиниці будь-які, аби однакові. */
export type Box = { text: string; x: number; y: number; width: number; height: number };

/** Проміжок між шматками у частках висоти рядка: менший це те саме слово, більший це вже інша колонка. */
const WORD = 0.16;
const COLUMN = 1.3;

type Line = Box & { /** Окремі шматки рядка: слова однієї колонки разом. */ parts: Box[] };

/** Шматки одного рядка. Той самий текст на тому самому місці вдруге це «жирний», намальований двічі. */
function lines(boxes: readonly Box[]): Line[] {
  const rows: Box[][] = [];
  for (const box of [...boxes].sort((a, b) => a.y + a.height / 2 - (b.y + b.height / 2))) {
    const middle = box.y + box.height / 2;
    const row = rows
      .slice(-3)
      .find((r) =>
        r.some(
          (o) =>
            Math.abs(o.y + o.height / 2 - middle) < 0.35 * Math.min(Math.max(o.height, box.height), 2 * Math.min(o.height, box.height)),
        ),
      );
    if (row) row.push(box);
    else rows.push([box]);
  }
  return rows.map((row) => {
    const parts: Box[] = [];
    for (const box of row.sort((a, b) => a.x - b.x)) {
      const last = parts.at(-1);
      const size = last ? Math.min(last.height, box.height) : 0;
      if (last && box.x - last.x < size * 0.1 && box.text === last.text) continue;
      const gap = last ? box.x - (last.x + last.width) : Infinity;
      if (last && gap < size * COLUMN) {
        const blank = gap > size * WORD && !/\s$/.test(last.text) && !/^\s/.test(box.text);
        parts[parts.length - 1] = merge(last, box, blank ? ' ' : '');
      } else parts.push(box);
    }
    return { ...parts.reduce((a, b) => merge(a, b, '   ')), parts };
  });
}

function merge(a: Box, b: Box, glue: string): Box {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    text: a.text + glue + b.text,
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y,
  };
}

/** Колонками: рядки, що стоять один під одним, разом, навіть коли поруч інша колонка. */
function blocks(rows: readonly Line[]): string {
  const found: Box[][] = [];
  for (const part of rows.flatMap((r) => r.parts)) {
    const fits = found.filter((block) => {
      const last = block[block.length - 1];
      const shared = Math.min(last.x + last.width, part.x + part.width) - Math.max(last.x, part.x);
      const below = part.y - (last.y + last.height);
      return (
        shared > 0.3 * Math.min(last.width, part.width) && below < 1.6 * Math.max(last.height, part.height) && below > -0.5 * part.height
      );
    });
    // З кількох колонок угорі беремо ту, до якої рядок рівніше стоїть.
    const middle = (b: Box) => b.x + b.width / 2;
    const off = (block: Box[]) => {
      const last = block[block.length - 1];
      return Math.min(Math.abs(last.x - part.x), Math.abs(middle(last) - middle(part)));
    };
    const block = fits.sort((a, b) => off(a) - off(b))[0];
    if (block) block.push(part);
    else found.push([part]);
  }
  return found.map((block) => block.map((b) => b.text).join('\n')).join('\n\n');
}

/**
 * Два порядки читання того самого аркуша: рядками зліва направо і колонками зверху вниз. Квиток авіакомпанії має зміст
 * рядками, а підтвердження готелю колонками, і з самих місць цього не видно, тому вибирає той, хто розуміє зміст.
 */
export function readings(sheets: readonly (readonly Box[])[]): [string, string] {
  const read = sheets.map(lines);
  return [read.map((rows) => rows.map((r) => r.text).join('\n')).join('\n\n'), read.map(blocks).join('\n\n')];
}
