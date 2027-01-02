/**
 * Сторінка в App Store для `eas metadata:push`: тексти з listing.cjs, знімки з shots/.
 * Репозиторій відкритий, тому імені, пошти й телефону для Apple тут немає: вони приходять зі змінних.
 * Як цим користуватись, написано в store/README.md.
 */
const fs = require('node:fs');
const path = require('node:path');
const { load, root } = require('../scripts/load.cjs');
const listing = require('./listing.cjs');

const env = (name, what) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Бракує змінної ${name}: ${what}. Див. store/README.md`);
  return value;
};

const shots = (device) =>
  fs
    .readdirSync(path.join(root, 'store/shots', device))
    .filter((file) => file.endsWith('.jpg'))
    .sort()
    .map((file) => `./store/shots/${device}/${file}`);

/** Застосунок для всіх: ні насильства, ні азарту, ні чужих текстів. Відповіді анкети App Store про вік. */
const advisory = {
  alcoholTobaccoOrDrugUseOrReferences: 'NONE',
  contests: 'NONE',
  gamblingSimulated: 'NONE',
  horrorOrFearThemes: 'NONE',
  matureOrSuggestiveThemes: 'NONE',
  medicalOrTreatmentInformation: 'NONE',
  profanityOrCrudeHumor: 'NONE',
  sexualContentGraphicAndNudity: 'NONE',
  sexualContentOrNudity: 'NONE',
  violenceCartoonOrFantasy: 'NONE',
  violenceRealistic: 'NONE',
  violenceRealisticProlongedGraphicOrSadistic: 'NONE',
  gambling: false,
  lootBox: false,
  unrestrictedWebAccess: false,
  kidsAgeBand: null,
  ageRatingOverride: 'NONE',
  koreaAgeRatingOverride: 'NONE',
};

module.exports = () => {
  const { info, notes } = listing({
    site: env('EXPO_PUBLIC_YIDU_SITE', 'адреса сайту з приватністю й підтримкою').replace(/\/+$/, ''),
    server: Boolean(process.env.EXPO_PUBLIC_YIDU_URL && process.env.EXPO_PUBLIC_YIDU_KEY),
    crossings: load('data/crossings.ts').CROSSINGS.length,
    styles: load('data/embroidery.ts').STYLES.length,
  });
  return {
    configVersion: 0,
    apple: {
      copyright: `${new Date().getFullYear()} ${env('YIDU_OWNER', 'чиї права на застосунок')}`,
      categories: ['TRAVEL', 'UTILITIES'],
      advisory,
      // Після схвалення випускає власник, а оновлення розходяться тиждень: помилку можна спинити.
      release: { automaticRelease: false, phasedRelease: true },
      // Знімки лише українські: іншими мовами App Store показує знімки головної мови.
      info: { ...info, uk: { ...info.uk, screenshots: { APP_IPHONE_67: shots('iphone'), APP_IPAD_PRO_129: shots('ipad') } } },
      review: {
        firstName: env('YIDU_REVIEW_FIRST_NAME', 'з ким говорити перевіряльнику Apple'),
        lastName: env('YIDU_REVIEW_LAST_NAME', 'з ким говорити перевіряльнику Apple'),
        email: env('YIDU_REVIEW_EMAIL', 'пошта для перевіряльника Apple'),
        phone: env('YIDU_REVIEW_PHONE', 'телефон для перевіряльника Apple, з кодом країни'),
        demoRequired: false,
        notes,
      },
    },
  };
};
