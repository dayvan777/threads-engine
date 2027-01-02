import { pickTimeline } from './timeline-file';

const TEXT = '[{"startTime":"2026-12-03T08:10:00+01:00"}]';
const released = jest.fn();

beforeEach(() => {
  released.mockClear();
  URL.createObjectURL = () => 'blob:picked';
  URL.revokeObjectURL = released;
});
const field = () => document.querySelector<HTMLInputElement>('input[type=file]')!;
/** Браузер відкриває своє вікно, а в кінці каже полю, що вибрано. */
const choose = (file: File | null) => {
  if (!file) return void field().dispatchEvent(new Event('cancel'));
  Object.defineProperty(field(), 'files', { value: [file] });
  field().dispatchEvent(new Event('change'));
};

test('вибраний файл читається шматками просто у браузері', async () => {
  const picked = pickTimeline();
  choose(new File([TEXT], 'location-history.json', { type: 'application/json' }));
  const file = (await picked)!;
  expect(file.size).toBe(TEXT.length);
  expect(await file.read(0, 10)).toBe(TEXT.slice(0, 10));
  expect(await file.read(10, 1000)).toBe(TEXT.slice(10));
  file.close();
  expect(released).toHaveBeenCalledWith('blob:picked');
});

test('людина закрила вікно, нічого не вибравши', async () => {
  const picked = pickTimeline();
  choose(null);
  expect(await picked).toBeNull();
});
