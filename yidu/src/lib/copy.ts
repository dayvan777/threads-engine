/** Лише для браузера: копіює текст і кидає помилку, якщо сторінці це заборонено. */
export async function copyText(text: string): Promise<void> {
  // Першим іде старий спосіб: Clipboard API вбудованим сторінкам часто вимикають, а цей працює й там.
  if (copySelected(text)) return;
  await navigator.clipboard.writeText(text);
}

function copySelected(text: string): boolean {
  const selection = document.getSelection();
  if (!selection || typeof document.execCommand !== 'function') return false;
  // Звичайний елемент, а не поле: виділити його можна, не забираючи фокус у кнопки.
  const holder = document.createElement('span');
  holder.textContent = text;
  holder.setAttribute('aria-hidden', 'true');
  holder.style.cssText =
    'position:fixed;top:0;left:0;opacity:0;white-space:pre;user-select:text;-webkit-user-select:text;pointer-events:none';
  document.body.append(holder);
  const range = document.createRange();
  range.selectNodeContents(holder);
  selection.removeAllRanges();
  selection.addRange(range);
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    selection.removeAllRanges();
    holder.remove();
  }
}
