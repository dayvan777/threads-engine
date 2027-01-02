/**
 * Модуль modules/yidu-wake на комп'ютері без Mac не зібрати й не запустити. Тому стережемо хоча б те, на що він
 * спирається в чужому коді: оновиться Expo чи React Native, і тест скаже, що модуль треба переглянути.
 */
const run = (command: string, args: string[]): string => require('child_process').execFileSync(command, args, { encoding: 'utf8' });
const text = (file: string): string => require('fs').readFileSync(file, 'utf8');
const swift = () => text('modules/yidu-wake/ios/YiduWakeSubscriber.swift');

it('Expo бачить модуль і знає його підписника', () => {
  const search = ['expo-modules-autolinking', 'resolve', '--platform', 'apple', '--json'];
  const found = JSON.parse(run('node', ['--no-warnings', '--eval', "require('expo/bin/autolinking')", ...search]));
  const wake = found.modules.find((m: { packageName: string }) => m.packageName === 'yidu-wake');
  expect(wake.pods).toEqual([expect.objectContaining({ podName: 'YiduWake' })]);
  expect(JSON.stringify(wake.appDelegateSubscribers)).toContain('YiduWakeSubscriber');
  expect(swift()).toContain('public final class YiduWakeSubscriber: ExpoAppDelegateSubscriber');
});

it('React Native досі вміє стартувати без вікна, і другий старт нічого не робить', () => {
  const factory = (ext: string) => text(`node_modules/react-native/Libraries/AppDelegate/RCTRootViewFactory.${ext}`).replace(/\s+/g, ' ');
  const [first, second, third] = /@objc\((\w+):(\w+):(\w+):\)/.exec(swift())!.slice(1);
  expect(factory('h')).toMatch(new RegExp(`- \\(void\\)${first}:\\(.*?\\)\\w+ ${second}:\\(.*?\\)\\w+ ${third}:`));
  expect(factory('mm')).toMatch(/createReactHostIfNeeded:\(NSDictionary \*\)launchOptions [^{]*\{ if \(self\.reactHost\) \{ return; \}/);
});

it('сам Expo без екрана JavaScript не запускає: щойно навчиться, модуль треба прибрати', () => {
  const files = run('grep', ['-rlE', 'startReactNative\\(|initializeReactHost', 'node_modules/expo/ios']).trim().split('\n');
  expect(files.filter((file) => !file.includes('/Tests/'))).toEqual(['node_modules/expo/ios/Expo/ExpoAppSceneDelegate.swift']);
});
