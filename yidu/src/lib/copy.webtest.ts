import { copyText } from './copy';

const TEXT = 'Польща\n3–14 грудня: 12 днів';
const modern = jest.fn<Promise<void>, [string]>();
let copied: string | null = null;

beforeEach(() => {
  copied = null;
  modern.mockReset().mockResolvedValue();
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: modern } });
  document.execCommand = jest.fn(() => {
    copied = document.getSelection()?.toString() ?? '';
    return true;
  });
});

test('вбудованій сторінці забороняють Clipboard API, але текст усе одно копіюється', async () => {
  modern.mockRejectedValue(new Error('NotAllowedError'));
  await copyText(TEXT);
  expect(copied).toBe(TEXT);
  expect(document.body.textContent).not.toContain('Польща');
});

test('фокус лишається на кнопці, яку натиснули', async () => {
  const button = document.body.appendChild(document.createElement('button'));
  button.focus();
  await copyText(TEXT);
  expect(document.activeElement).toBe(button);
  button.remove();
});

test('старий спосіб не спрацював: пробуємо новий, і лише потім кажемо про відмову', async () => {
  document.execCommand = jest.fn(() => false);
  await copyText(TEXT);
  expect(modern).toHaveBeenCalledWith(TEXT);
  modern.mockRejectedValue(new Error('NotAllowedError'));
  await expect(copyText(TEXT)).rejects.toThrow();
});
