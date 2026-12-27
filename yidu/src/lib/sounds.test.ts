import { act } from '@testing-library/react-native';
import { useStore } from '@/state/store';

/** Програвач живе в iOS. Тут підробка на межі з ним: що завантажено, чи грає і в якому режимі. */
const mockAudio = { linked: true, mode: [] as object[], players: [] as { source: unknown; plays: number; from: number[] }[] };
jest.mock('expo', () => ({
  ...jest.requireActual('expo'),
  requireOptionalNativeModule: (name: string) => (name === 'ExpoAudio' && mockAudio.linked ? {} : null),
}));
jest.mock('expo-audio', () => ({
  setAudioModeAsync: async (mode: object) => void mockAudio.mode.push(mode),
  createAudioPlayer: (source: unknown) => {
    const player = { source, plays: 0, from: [] as number[] };
    mockAudio.players.push(player);
    return { seekTo: async (at: number) => void player.from.push(at), play: () => void player.plays++ };
  },
}));

const load = () => {
  let sounds!: typeof import('./sounds');
  jest.isolateModules(() => {
    // Налаштування ті самі, а програвачі щоразу нові, ніби застосунок щойно запустили.
    jest.doMock('@/state/store', () => ({ useStore }));
    sounds = require('./sounds');
  });
  return sounds;
};
const settle = () => act(async () => {});
const allow = (sounds: boolean) => useStore.setState((s) => ({ settings: { ...s.settings, sounds } }));

beforeEach(() => {
  Object.assign(mockAudio, { linked: true, mode: [], players: [] });
  allow(true);
});

test('вимкнені звуки мовчать і навіть не завантажуються', async () => {
  const { play } = load();
  allow(false);
  play('stamp');
  await settle();
  expect(mockAudio.players).toEqual([]);
  expect(mockAudio.mode).toEqual([]);
});

test('слухається перемикача тиші на телефоні й не зупиняє чужу музику', async () => {
  const { play } = load();
  play('tick');
  play('tea');
  await settle();
  expect(mockAudio.mode).toEqual([expect.objectContaining({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' })]);
});

test('кожен звук завантажується раз і щоразу грає з початку', async () => {
  const { play } = load();
  play('tick');
  await settle();
  play('tick');
  play('stamp');
  await settle();
  expect(mockAudio.players.map((p) => p.plays)).toEqual([2, 1]);
  expect(mockAudio.players[0].from).toEqual([0]);
});

test('без звукового модуля, як у старій збірці, просто тихо', async () => {
  mockAudio.linked = false;
  const { play } = load();
  expect(() => play('success')).not.toThrow();
  await settle();
  expect(mockAudio.players).toEqual([]);
});
