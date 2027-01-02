import { File, Paths } from 'expo-file-system';

/**
 * Вікно вибору файла. Його малює система, тож у тестах його немає: одразу вертаємо копію з таким вмістом,
 * яку iOS кладе застосунку в тимчасову теку. `null`: людина передумала. `until`: вікно ще відкрите.
 * Самі файли живуть у пам'яті, їх підміняє jest-expo.
 */
export function choose(content: string | null, until?: Promise<void>): { copy: File } {
  const copy = new File(Paths.cache, 'picked.json');
  const pick = jest.spyOn(File, 'pickFileAsync').mockClear();
  pick.mockImplementation((async () => {
    await until;
    if (content === null) return { canceled: true, result: null };
    copy.writeSync(content);
    return { canceled: false, result: new File(copy.uri) };
  }) as never);
  return { copy };
}
