import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { toISO, today } from '@/lib/dates';
import { shareBackup } from './backup-files';

jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => {}) }));

it('копію легко впізнати у Файлах: назва застосунку й сьогоднішня дата', async () => {
  await shareBackup('{"app":"yidu"}');
  await shareBackup('{"app":"yidu","version":1}');
  const [uri, options] = jest.mocked(Sharing.shareAsync).mock.calls[1];
  expect(decodeURIComponent(uri).split('/').at(-1)).toBe(`Їду, копія ${toISO(today())}.json`);
  expect(options?.mimeType).toBe('application/json');
  expect(await new File(uri).text()).toBe('{"app":"yidu","version":1}');
});
