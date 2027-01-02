/**
 * Вигадана родина для знімків магазину: та сама, що в прикладі застосунку, тільки паспорти в усіх чинні.
 * Дати відносні, тож знімки можна зробити будь-якого дня.
 */
const { load } = require('../../scripts/load.cjs');

const { demoData } = load('state/demo.ts');
const { toISO } = load('lib/dates.ts');

module.exports = (today) => {
  const data = demoData(today);
  return {
    ...data,
    settings: { ...data.settings, sample: false, remindersAsked: true },
    travelers: data.travelers.map((t) => ({ ...t, passport: { ...t.passport, expires: toISO(today + 1500) } })),
    // Андрій свої дні майже вибрав, тож до Австрії їдуть без нього.
    trips: data.trips.map((t) => (t.id === 'd9' ? { ...t, travelerIds: ['olena', 'sofiia'] } : t)),
  };
};
