import { File } from 'expo-file-system';
import { choose } from '@/testing/files';
import { pickTimeline } from './timeline-file';

const TEXT = '{"semanticSegments":[{"startTime":"2026-12-03T08:10:00+01:00"}],"note":"дім"}';
const bytes = (text: string) => new TextEncoder().encode(text).length;

test('файл читається шматками: цілим у пам’ять він не потрапляє', async () => {
  choose(TEXT);
  const file = (await pickTimeline())!;
  expect(file.size).toBe(bytes(TEXT));
  expect(await file.read(0, 20)).toBe(TEXT.slice(0, 20));
  expect(await file.read(20, 1000)).toBe(TEXT.slice(20));
  expect(await file.read(file.size, 1000)).toBe('');
  file.close();
});

test('дочитали, і копії файла в телефоні більше немає', async () => {
  const { copy } = choose(TEXT);
  const file = (await pickTimeline())!;
  expect(copy.exists).toBe(true);
  file.close();
  expect(copy.exists).toBe(false);
  // Закрити вдруге не шкодить: екран могли покинути саме тоді, як файл дочитався.
  expect(() => file.close()).not.toThrow();
});

test('файл не відкрився: копії теж не лишається', async () => {
  const { copy } = choose(TEXT);
  jest.spyOn(File.prototype, 'open').mockImplementationOnce(() => {
    throw new Error('busy');
  });
  await expect(pickTimeline()).rejects.toThrow('busy');
  expect(copy.exists).toBe(false);
});

test('людина передумала вибирати', async () => {
  choose(null);
  expect(await pickTimeline()).toBeNull();
});
