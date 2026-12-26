/** Чи прийшов фокус із клавіатури, а не від миші чи пальця. */
export function byKeyboard(node: unknown): boolean {
  try {
    return (node as Element).matches(':focus-visible');
  } catch {
    return true;
  }
}

/** Елемент у фокусі видно повністю: сам браузер прокручує лише те, чого не видно зовсім. */
export function reveal(node: unknown): void {
  if (byKeyboard(node)) (node as Element).scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}
