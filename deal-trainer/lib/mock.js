// Offline stand-in for Claude, used by `npm run mock` and the UI tests (TRAINER_MOCK=1).
import { CRITERIA } from './coach.js';

const LINES = {
  de: ['Hm. Und wer genau ist dieser Käufer?', 'Provision? Damit habe ich schlechte Erfahrungen gemacht.', 'Okay, schicken Sie mir das schriftlich, dann schauen wir weiter.'],
  en: ['Hm. And who exactly is this buyer?', 'Commission? I have had bad experiences with that.', 'Okay, send it to me in writing and we will see.'],
  ru: ['Хм. А кто именно этот покупатель?', 'Комиссия? У меня был плохой опыт с этим.', 'Хорошо, пришлите это письменно, посмотрим.'],
};

export function mockTurn({ lang, difficulty, history }) {
  const n = history.filter((m) => m.who === 'me').length;
  const lines = LINES[lang];
  return {
    reply: lines[(n - 1) % lines.length],
    trust: Math.min(90, 25 + n * 15),
    deal_chance: Math.min(85, 10 + n * 18),
    mood: n < 2 ? 'skeptisch' : 'interessiert',
    call_over: n >= 6,
    coach_hint: difficulty === 'easy' ? 'Frag nach seiner Auslastung, bevor du über Provision sprichst.' : '',
  };
}

export function mockDebrief({ history }) {
  const mine = history.filter((m) => m.who === 'me');
  const scores = [6, 4, 5, 3, 2, 5];
  const criteria = CRITERIA.map((id, i) => ({ id, score: scores[i], comment: 'Beispielkommentar im Demo-Modus.' }));
  return {
    outcome: 'next_step',
    headline: 'Solider Einstieg, aber die Provision hast du zu spät angesprochen.',
    criteria,
    strengths: ['Klarer Grund für den Anruf.', 'Ruhig geblieben beim ersten Einwand.', 'Termin vorgeschlagen.'],
    improvements: ['Mehr Fragen zur Auslastung stellen.', 'Provisionsvereinbarung vor dem Käufernamen sichern.', 'Konkretes Datum für den nächsten Schritt nennen.'],
    rewrite: {
      you_said: mine[0]?.text ?? '',
      better: 'Herr Brenner, ich habe einen konkreten Käufer für sechs Maschinen. Bevor ich Details nenne, möchte ich kurz klären, ob Sie Exportkapazität für Q2 haben.',
      why: 'Du weckst Interesse und behältst deine Karte in der Hand.',
    },
    hidden_agenda: 'Brenner hatte im Q2 freie Kapazität und hätte 3 % akzeptiert. Das Signal „wir sind gut ausgelastet“ war ein Bluff.',
    total: Math.round((scores.reduce((a, b) => a + b, 0) / 60) * 100),
  };
}
