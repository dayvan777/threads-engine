import { requireOptionalNativeModule } from 'expo';
import type { AudioPlayer } from 'expo-audio';
import { type Sound, SOUNDS } from '@/data/sounds';
import { useStore } from '@/state/store';

type Audio = typeof import('expo-audio');

const WEB = process.env.EXPO_OS === 'web';
/** Пакет падає вже під час завантаження, якщо в збірці немає його нативної частини. Тому спершу питаємо про неї. */
const load = (): Audio | null => (WEB || requireOptionalNativeModule('ExpoAudio') ? (require('expo-audio') as Audio) : null);

/** Телефон у тихому режимі: мовчимо. Музика чи подкаст у навушниках грають далі. */
const polite = (audio: Audio) => {
  // У Safari на iPhone те саме просять у сторінки.
  const page = WEB ? (navigator as { audioSession?: { type: string } }).audioSession : undefined;
  if (page) page.type = 'ambient';
  return audio.setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
};

let mode: Promise<void> | null = null;
const players = new Map<Sound, AudioPlayer>();

async function start(name: Sound) {
  const audio = load();
  if (!audio) return;
  await (mode ??= polite(audio));
  let player = players.get(name);
  if (player) await player.seekTo(0);
  else players.set(name, (player = audio.createAudioPlayer(SOUNDS[name])));
  player.play();
}

/** Грає звук, якщо людина їх не вимкнула. Завантажує його аж тоді, коли він уперше потрібен. */
export function play(name: Sound) {
  // Звук лише прикраса: якщо він не зіграв, нічого не сталося.
  if (useStore.getState().settings.sounds) start(name).catch(() => {});
}
