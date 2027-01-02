import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import type { Trip } from '@/domain/travel';
import { today } from '@/lib/dates';
import * as papers from '@/lib/papers';
import { demoData } from '@/state/demo';
import { useInbox } from '@/state/inbox';
import { useStore } from '@/state/store';
import * as sample from '@/testing/tickets';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
jest.mock('@/lib/papers', () => ({
  ...jest.requireActual('@/lib/papers'),
  __esModule: true,
  SIGHT: true,
  SHOTS: true,
  pickFiles: jest.fn(),
  pickShots: jest.fn(),
  copied: jest.fn(),
  look: jest.fn(),
  openPdf: jest.fn(),
  incoming: jest.fn(),
  dropIncoming: jest.fn(),
}));
const phone = jest.mocked(papers);
const { readFileSync } = require('node:fs');

const trip = (country: Trip['country'], start: string, end: string | null, more: Partial<Trip> = {}): Trip => ({
  id: 'old',
  travelerIds: ['olena'],
  country,
  start,
  end,
  ...more,
});
const trips = () => useStore.getState().trips;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  phone.incoming.mockReset().mockReturnValue([]);
  phone.dropIncoming.mockReset();
  phone.pickFiles.mockReset().mockResolvedValue([]);
  phone.pickShots.mockReset().mockResolvedValue([]);
  phone.look.mockReset().mockResolvedValue([]);
  phone.openPdf.mockReset().mockResolvedValue([]);
  useInbox.setState({ papers: [], open: false });
  const demo = demoData(today());
  useStore.setState({ ...demo, travelers: [demo.travelers[0]], trips: [], drafts: {}, onboarded: true, ready: true });
});

const open = () => renderRouter('./src/app', { initialUrl: '/ticket' });
const button = (name: RegExp | string) => screen.getByRole('button', { name });
const tap = (name: RegExp | string) => fireEvent.press(button(name));
const choose = (role: 'radio' | 'checkbox' | 'switch', name: string) => fireEvent.press(screen.getByRole(role, { name }));
const sees = (text: RegExp | string) => expect(screen.getByText(text)).toBeOnTheScreen();
/** Відповідь угорі так, як її почує VoiceOver. */
const answer = (text: RegExp | string) => expect(screen.getByRole('header', { name: text })).toBeOnTheScreen();
/** Читання файла триває, поки Клек іде. */
const wait = () => act(async () => jest.advanceTimersByTimeAsync(2000));

const paste = async (text: string) => {
  const app = await open();
  await tap(/^Вставити текст/);
  await fireEvent.changeText(screen.getByLabelText('Текст квитка або листа'), text);
  await tap('Прочитати текст');
  return app;
};
const fixture = (name: string, drop = jest.fn()) => ({
  bytes: async () => new Uint8Array(readFileSync(`src/testing/pdf/${name}.pdf`)),
  uri: `file:///${name}.pdf`,
  drop,
});

describe('звідки взяти квиток', () => {
  it('файл, знімок екрана або текст, і чесно про те, що лишається в телефоні', async () => {
    await open();
    for (const name of [/^Вибрати файл/, /^Вибрати знімок екрана/, /^Вставити текст/]) expect(button(name)).toBeOnTheScreen();
    sees(/^Квиток читає сам телефон, нікуди не надсилає/);
    sees(/натисни «Поділитись» і вибери «Їду»/);
  });

  it('передумали вибирати: нічого не змінюється', async () => {
    await open();
    await tap(/^Вибрати файл/);
    await tap(/^Вибрати знімок екрана/);
    await wait();
    expect(button(/^Вибрати файл/)).toBeOnTheScreen();
  });

  it('подвійний дотик відкриває одне системне вікно', async () => {
    let close: (papers: []) => void = () => {};
    phone.pickFiles.mockReturnValue(new Promise((done) => (close = done)));
    await open();
    await tap(/^Вибрати файл/);
    await tap(/^Вибрати файл/);
    expect(phone.pickFiles).toHaveBeenCalledTimes(1);
    await act(async () => close([]));
    await tap(/^Вибрати файл/);
    expect(phone.pickFiles).toHaveBeenCalledTimes(2);
  });

  it('файл читається, показується, а копія стирається', async () => {
    const drop = jest.fn();
    phone.pickFiles.mockResolvedValue([fixture('pdfkit-uz', drop)]);
    await open();
    await tap(/^Вибрати файл/);
    expect(screen.getByLabelText('Читаємо квиток')).toBeOnTheScreen();
    await wait();
    answer(/^З 5 січня 2027 можна бути/);
    expect(drop).toHaveBeenCalled();
    expect(trips()).toEqual([]);
  });

  it('скопійований лист читається одним дотиком', async () => {
    phone.copied.mockResolvedValue(sample.GERMAN);
    await open();
    await tap(/^Вставити текст/);
    await tap('Вставити скопійоване');
    answer(/^Можна їхати\. 9 днів у Німеччині/);
  });

  it('скопійованого немає або телефон не дозволив: кажемо, що робити', async () => {
    phone.copied.mockResolvedValue('');
    await open();
    await tap(/^Вставити текст/);
    await tap('Вставити скопійоване');
    sees(/^Скопійованого тексту не видно\. Скопіюй його ще раз/);
  });

  it('скопійоване не про дорогу: лишається в полі, щоб можна було дописати', async () => {
    phone.copied.mockResolvedValue('Молоко, 2 шт.');
    await open();
    await tap(/^Вставити текст/);
    await tap('Вставити скопійоване');
    sees(/^Дороги тут не видно/);
    expect(screen.getByLabelText('Текст квитка або листа').props.value).toBe('Молоко, 2 шт.');
  });

  it('текст: чого не зрозуміли, те пояснюємо біля поля, а написане не губимо', async () => {
    await paste('Дякуємо за покупку! Молоко, 2 шт.');
    sees(/^Дороги тут не видно/);
    expect(screen.getByLabelText('Текст квитка або листа').props.value).toBe('Дякуємо за покупку! Молоко, 2 шт.');
  });
});

describe('прочитали все', () => {
  it('відповідь, квиток і поїздка одним дотиком, а «Скасувати» повертає як було', async () => {
    const app = await paste(sample.GERMAN);
    answer(/^Можна їхати\. 9 днів у Німеччині, 5–13 січня 2027/);
    expect(
      screen.getByLabelText(/^Туди: Львів, Україна, 5 січня 2027, 18:30 – Берлін, Німеччина, 6 січня 2027, 11:45\. Автобус$/),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Назад: Берлін, Німеччина, 12 січня 2027, 10:00 – Львів/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Олена: лишиться/)).toBeOnTheScreen();
    expect(trips()).toEqual([]);
    await tap('Додати поїздку');
    expect(trips()).toEqual([
      expect.objectContaining({ travelerIds: ['olena'], country: 'DE', start: '2027-01-05', end: '2027-01-13', transport: 'bus' }),
    ]);
    expect(app.getPathname()).toBe('/');
    sees('Поїздку до Німеччини додано');
    await tap('Скасувати дію');
    expect(trips()).toEqual([]);
  });

  it('ні імен, ні номерів, ні самого тексту в записах не лишається', async () => {
    await paste(sample.ECOLINES.replace('Коваль Андрей', 'Коваль Андрей, паспорт XX000000'));
    await tap(/^12 січня 2027/);
    await tap('Додати поїздку');
    expect(trips()[0]).toMatchObject({ country: 'LV', start: '2027-01-05', end: '2027-01-12' });
    const kept = JSON.stringify(useStore.getState());
    for (const secret of ['Коваль', 'XX000000', '0001234', '1990', 'ECOLINES', '14:35']) expect(kept).not.toContain(secret);
  });

  it('нічна дорога: кажемо, з якого дня рахуємо', async () => {
    await paste(sample.GERMAN);
    sees(/кордон буде 5 або 6 січня\. Рахуємо з 5 січня/);
  });

  it('дату можна посунути, і відповідь рахується заново', async () => {
    await paste(sample.GERMAN);
    await tap("В'їзд пізніше");
    await tap('Виїзд раніше');
    answer(/^Можна їхати\. 7 днів у Німеччині, 6–12 січня 2027/);
    await tap('Додати поїздку');
    expect(trips()[0]).toMatchObject({ start: '2027-01-06', end: '2027-01-12' });
  });

  it('днів не вистачає: видно, кому й скільки, і є готові дати', async () => {
    useStore.setState({ trips: [trip('PL', '2026-10-01', '2026-12-23')] });
    await paste(sample.GERMAN);
    answer(/^Олена: бракує 3 днів\. 9 днів у Німеччині/);
    await tap(/^Повернутись /);
    answer(/^Можна їхати/);
  });

  it('кілька людей: за замовчуванням ти, решту можна додати', async () => {
    useStore.setState({ travelers: demoData(today()).travelers });
    await paste(sample.GERMAN);
    await choose('checkbox', 'Андрій');
    await tap('Додати поїздку');
    expect(trips()[0].travelerIds).toEqual(['olena', 'andrii']);
  });

  it('поїздка вже минула: записуємо в паспорт', async () => {
    const app = await paste(sample.GERMAN.replaceAll('Januar 2027', 'November 2026'));
    answer(/^Ця поїздка вже була\. 9 днів/);
    sees(/^Якщо додати: /);
    await tap('Додати поїздку');
    expect(app.getPathname()).toBe('/passport');
    expect(trips()).toHaveLength(1);
  });
});

describe('прочитали частину', () => {
  it('квиток лише туди: скільки можна бути, а день виїзду питаємо', async () => {
    await paste(sample.UZ_DAY);
    answer(/^З 5 січня 2027 можна бути 90 днів поспіль, до 4 квітня/);
    sees('Коли назад?');
    await tap('Вибрати день виїзду');
    expect(trips()).toEqual([]);
    await tap(/^12 січня 2027/);
    answer(/^Можна їхати\. 8 днів у Польщі/);
    await tap('Додати поїздку');
    expect(trips()[0]).toMatchObject({ country: 'PL', start: '2027-01-05', end: '2027-01-12', transport: 'train' });
  });

  it('до квитка туди додаємо квиток назад', async () => {
    await paste('Автобус Київ - Краків 20.12.2026 08:00');
    await tap('Додати квиток назад');
    sees('Тепер квиток назад');
    await tap(/^Вставити текст/);
    await fireEvent.changeText(screen.getByLabelText('Текст квитка або листа'), sample.HOME);
    await tap('Прочитати текст');
    answer(/9 днів у Польщі, 20–28 грудня/);
    expect(screen.getByLabelText(/^Назад: Краків/)).toBeOnTheScreen();
  });

  it('передумали додавати квиток назад: перший лишається', async () => {
    await paste(sample.UZ_DAY);
    await tap('Додати квиток назад');
    await tap('Без квитка назад');
    answer(/^З 5 січня 2027 можна бути/);
  });

  it('уже там: досить сказати «Ще там»', async () => {
    await paste(sample.UZ_DAY.replaceAll('05.01.2027', '20.12.2026'));
    answer(/^Ще там чи вже вдома/);
    await choose('switch', 'Ще там');
    await tap('Додати поїздку');
    expect(trips()[0]).toMatchObject({ start: '2026-12-20', end: null });
  });

  it('країни не видно: просимо вибрати', async () => {
    await paste('Ryanair FR1234\nDEPARTS 06:25\n05JAN27  12A');
    answer(/^Яка це країна/);
    await tap('Вибрати країну');
    await choose('radio', 'Польща');
    await tap(/^9 січня 2027/);
    await tap('Додати поїздку');
    expect(trips()[0]).toMatchObject({ country: 'PL', start: '2027-01-05', end: '2027-01-09', transport: 'plane' });
  });

  it('дати не видно: просимо вибрати', async () => {
    await paste('FlixBus Київ - Прага');
    answer(/^Коли їдеш/);
    await tap(/^28 грудня 2026/);
    await tap(/^30 грудня 2026/);
    await tap('Додати поїздку');
    expect(trips()[0]).toMatchObject({ country: 'CZ', start: '2026-12-28', end: '2026-12-30' });
  });
});

describe('поїздка вже є', () => {
  it('та сама: відкриваємо її, другої не робимо', async () => {
    useStore.setState({ trips: [trip('DE', '2027-01-05', '2027-01-13')] });
    const app = await paste(sample.GERMAN);
    answer(/^Ця поїздка вже записана/);
    expect(screen.queryByRole('button', { name: 'Додати поїздку' })).toBeNull();
    await tap('Відкрити поїздку');
    expect(app.getPathnameWithParams()).toBe('/trip?id=old');
  });

  it('інші дати: оновлюємо записану', async () => {
    useStore.setState({ trips: [trip('DE', '2027-01-04', '2027-01-10')] });
    await paste(sample.GERMAN);
    sees(/^Зараз записано 4.*10 січня 2027\. Оновимо дати/);
    await tap('Оновити поїздку');
    expect(trips()).toEqual([expect.objectContaining({ id: 'old', start: '2027-01-05', end: '2027-01-13' })]);
    sees('Поїздку до Німеччини оновлено');
  });

  it('квиток додому закриває поїздку, що триває', async () => {
    useStore.setState({ trips: [trip('PL', '2026-12-20', null)] });
    await paste(sample.HOME);
    answer(/^Днів вистачає\. 9 днів у Польщі, 20–28 грудня/);
    await tap('Записати виїзд');
    expect(trips()).toEqual([expect.objectContaining({ id: 'old', start: '2026-12-20', end: '2026-12-28' })]);
    sees('Виїзд 28 грудня записано');
  });

  it("квиток додому, а поїздки немає: питаємо про день в'їзду", async () => {
    await paste(sample.HOME);
    answer(/^Коли був в'їзд/);
    await tap(/^20 грудня 2026/);
    await tap('Додати поїздку');
    expect(trips()[0]).toMatchObject({ country: 'PL', start: '2026-12-20', end: '2026-12-28' });
  });
});

describe('записувати нічого', () => {
  it('дорога Україною', async () => {
    await paste('Укрзалізниця\nПоїзд 743 Київ - Львів\n05.01.2027 06:25 - 05.01.2027 11:50');
    answer(/^Це поїздка Україною/);
    await tap('Вибрати інший квиток');
    expect(button(/^Вибрати файл/)).toBeOnTheScreen();
  });

  it('приклад: усе видно, але вигадане не записується', async () => {
    await open();
    await tap('Подивитись на прикладі');
    sees('Приклад');
    answer(/днів у Польщі/);
    await tap('Вибрати свій квиток');
    expect(button(/^Вибрати файл/)).toBeOnTheScreen();
    expect(trips()).toEqual([]);
  });
});

describe('не вийшло', () => {
  const choosing = async (...files: ReturnType<typeof fixture>[]) => {
    phone.pickFiles.mockResolvedValue(files);
    const app = await open();
    await tap(/^Вибрати файл/);
    await wait();
    return app;
  };

  it('файл під паролем: радимо знімок екрана', async () => {
    phone.openPdf.mockRejectedValue(Object.assign(new Error('locked'), { code: 'ERR_LOCKED' }));
    await choosing(fixture('locked-user'));
    answer(/^Файл закрито паролем/);
    phone.pickShots.mockResolvedValue([{ text: sample.GERMAN }]);
    await tap('Вибрати знімок екрана');
    await wait();
    answer(/^Можна їхати/);
  });

  it('у файлі немає дороги: даємо вставити текст', async () => {
    phone.pickFiles.mockResolvedValue([{ text: 'Чек. Молоко, 2 шт.' }]);
    await open();
    await tap(/^Вибрати файл/);
    await wait();
    answer(/^Дороги у файлі не видно/);
    expect(button('Вибрати інший файл')).toBeOnTheScreen();
    await tap('Вставити текст');
    expect(screen.getByLabelText('Текст квитка або листа')).toBeOnTheScreen();
  });

  it('файл не читається, і поїздку можна додати вручну', async () => {
    const app = await choosing({ bytes: async () => Promise.reject(new Error('gone')), uri: 'file:///x.pdf', drop: jest.fn() });
    answer(/^Файл не відкрився/);
    await tap('Додати вручну');
    expect(app.getPathname()).toBe('/trip');
  });

  it('один із файлів не прочитався: показуємо решту і кажемо про це', async () => {
    phone.pickFiles.mockResolvedValue([{ text: sample.GERMAN }, { text: 'Чек' }]);
    await open();
    await tap(/^Вибрати файл/);
    await wait();
    answer(/^Можна їхати/);
    sees(/^Один із файлів прочитати не вдалося/);
  });
});

describe('поділились із застосунком', () => {
  it('спершу читаємо, а тоді стираємо копію', async () => {
    const order: string[] = [];
    phone.dropIncoming.mockImplementation(() => void order.push('стерли'));
    useInbox.setState({
      papers: [
        {
          ...fixture('pdfkit-uz'),
          bytes: async () => (order.push('читаємо'), new Uint8Array(readFileSync('src/testing/pdf/pdfkit-uz.pdf'))),
        },
      ],
    });
    await open();
    await wait();
    answer(/^З 5 січня 2027 можна бути/);
    expect(order).toEqual(['читаємо', 'стерли']);
    expect(useInbox.getState()).toEqual({ papers: [], open: true });
    await act(async () => router.back());
    expect(useInbox.getState().open).toBe(false);
  });

  it('другий квиток, якщо він про дорогу назад, доповнює перший, а якщо про інше, замінює', async () => {
    useInbox.setState({ papers: [{ text: 'Автобус Київ - Краків 20.12.2026 08:00' }] });
    await open();
    await wait();
    await act(async () => useInbox.setState({ papers: [{ text: sample.HOME }] }));
    await wait();
    answer(/9 днів у Польщі, 20–28 грудня/);
    await act(async () => useInbox.setState({ papers: [{ text: sample.GERMAN }] }));
    await wait();
    answer(/9 днів у Німеччині/);
  });
});
