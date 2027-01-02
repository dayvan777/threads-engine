/**
 * Вигадані квитки й бронювання. Порядок і підписи полів узято з відкритих описів (зокрема з розбирачів KDE Itinerary),
 * імена, номери, години й адреси вигадані. На справжніх квитках розбір не перевірено.
 */
export const UZ_DAY = `
ПОСАДКОВИЙ ДОКУМЕНТ                         АТ «Укрзалізниця»
УЗ 000B2C3D-4E5F-6071-0001
Прізвище, Ім'я     КОВАЛЕНКО ОЛЕНА
Поїзд              715 К               Вагон  3 П        Місце  015 Повний
Відправлення       КИЇВ-ПАСАЖИРСЬКИЙ   Дата/час відпр.   05.01.2027 06:25
Призначення        ПЕРЕМИШЛЬ ГОЛ.      Дата/час приб.    05.01.2027 13:40
Вартість=1245.60 грн (квиток 1010.20 + плацкарта 235.40)
Дата/час оплати    20.12.2026 15:32    ФН ПРРО 4000123456
Посадка закінчується за 5 хвилин до відправлення.
`;

/** Літери «i» латинські, поїзд нічний. */
export const UZ_NIGHT = `
Електронний квиток
Поїзд 749 К  Київ-Пас. - Вiдень
Вiдправлення: 2200001 Київ-Пасажирський, 05.01.2027, 21:10
Прибуття: 8100001 Вiдень Гол., 06.01.2027, 20:38
Вагон 21, мiсце 46
Пасажир: Коваленко Олена, дата народження 12.03.1990
`;

export const FLIX_PDF = `
FlixBus                                              Квиток # 3012345678
Вівторок, 5 січня 2027
18:30   Київ, Центральний автовокзал                 Олена Коваленко      12A
        просп. Науки 1, 03028 Київ, Україна
        Автобус 1234
        Напрямок Вроцлав
06 січ.
08:15   Краків МДА                                   Дорослі: 1
        вул. Босацька 18, 31-505 Краків, Польща
Номер платформи з'явиться на табло.
Flix SE, Friedenheimer Brücke 16, 80639 München, Deutschland
`;

export const FLIX_MAIL = `
Your booking confirmation #3012345678
Kyiv -> Berlin
Tue, 5 Jan 2027
18:30 Kyiv, Central Bus Station
Bus 1901 Direction Warsaw
07:20 Warsaw West Bus Station (6 Jan)
Transfer 1h 40min
09:00 Warsaw West Bus Station
Bus 245 Direction Paris
17:45 Berlin Central Bus Station
Total: 89.98 EUR
`;

export const ECOLINES = `
ECOLINES   Электронный билет № 0001234
Рейс: Киев - Рига
Отправление: Киев, автовокзал «Центральный»   05.01.2027   12:00
Прибытие:    Рига, Международный автовокзал   06.01.2027   14:35
Пассажир: Коваль Андрей   Дата рождения: 12.03.1990
Дата продажи: 20.12.2026 18:40
`;

export const INFOBUS = `
Квиток № 77-000123
Маршрут: Одеса - Прага
Відправлення                         Прибуття
05.01.2027 09:00                     06.01.2027 15:30
Одеса, АС «Привокзальна»             Прага, ÚAN Florenc
Перевізник: ТОВ «Приклад Тур», м. Львів, вул. Городоцька 1
Місце: 14    Ціна: 2800.00 грн
Дата продажу: 20.12.2026 18:40
`;

export const RYANAIR = `
Your Ryanair booking is confirmed
Reservation number: ABC123
Flight Out
FR 1234
Tue, 05 Jan 27
Krakow (KRK)   Dublin (DUB)
Depart 06:25   Arrive 08:20
Flight Back
FR 4321
Tue, 12 Jan 27
Dublin (DUB)   Krakow (KRK)
Depart 20:10   Arrive 23:55
Ms Olena Kovalenko
Ryanair DAC, Airside Business Park, Swords, Co. Dublin, Ireland
`;

export const WIZZ = `
Flight confirmation code: ABC123
GOING OUT              Flight Number: W6 1234
Departs from:                  Arrives to:
Budapest (BUD)                 Barcelona El Prat (BCN)
05/01/2027 06:25               05/01/2027 09:05
COMING BACK            Flight Number: W6 1235
Departs from:                  Arrives to:
Barcelona El Prat (BCN)        Budapest (BUD)
12/01/2027 21:55               13/01/2027 00:20
Wizz Air Hungary Ltd., 1103 Budapest, Kőér utca 2/A
`;

export const LOT = `
ELECTRONIC TICKET / ITINERARY RECEIPT
BOOKING REF: ABC123          ISSUE DATE: 20 DECEMBER 2026
FLIGHT     LO 752 - LOT POLISH AIRLINES          TUE 05 JANUARY 2027
DEPARTURE: CHISINAU, MD                          05 JAN 06:25
ARRIVAL:   WARSAW, PL (CHOPIN), TERMINAL A       05 JAN 07:10
FLIGHT     LO 279 - LOT POLISH AIRLINES          TUE 05 JANUARY 2027
DEPARTURE: WARSAW, PL (CHOPIN), TERMINAL A       05 JAN 08:05
ARRIVAL:   LONDON, GB (HEATHROW), TERMINAL 2     05 JAN 09:50
`;

export const EASYJET = `
Thank you for booking with easyJet (ABC123)
Krakow to London Gatwick
EZY1234
Dep Tue 05 Jan 06:25
Arr Tue 05 Jan 08:00
London Gatwick to Krakow
EZY1235
Dep Tue 12 Jan 19:40
Arr Tue 12 Jan 23:05
`;

/** Знімок посадкового талона після розпізнавання: рядки короткі, підписи над значеннями. */
export const BOARDING_PASS = `
BOARDING PASS
KOVALENKO/OLENA MRS
KRK          DUB
Krakow       Dublin
FLIGHT    DATE      SEAT
FR1234    05JAN27   12A
GATE CLOSES   DEPARTS
05:55         06:25
SEQ 045   QUEUE: PRIORITY
`;

export const BOOKING_EN = `
Booking.com   Confirmation number: 1234567890   PIN: 0000
Thanks, Olena! Your booking in Rome is confirmed.
Hotel Example Centrale
Check-in    Tuesday, January 5, 2027 (from 15:00)
Check-out   Tuesday, January 12, 2027 (until 11:00)
Your reservation: 7 nights, 1 room
Location    Via Esempio 12, 00185 Rome, Italy
Phone: +39 06 0000 0000
Free cancellation until January 3, 2027 23:59
`;

/** PDF Booking.com: число й місяць у різних рядках, дві колонки поруч, року немає. Саме такий порядок дає читання колонками. */
export const BOOKING_PDF_COLUMNS = `
CONFIRMATION NUMBER: 1234.567.890
Hotel Example Centrale
Address: Via Esempio 12
00185 Rome
Phone: +39 06 0000 0000

CHECK-IN
5
JANUARY
Tuesday
from 15:00

CHECK-OUT
12
JANUARY
Tuesday
until 11:00
`;
/** Той самий PDF рядками зліва направо: дат так не скласти. */
export const BOOKING_PDF_ROWS = `
CONFIRMATION NUMBER: 1234.567.890
Hotel Example Centrale        CHECK-IN     CHECK-OUT     ROOMS   NIGHTS
                              5            12            1 /     7
Address: Via Esempio 12       JANUARY      JANUARY
00185 Rome                    Tuesday      Tuesday
Phone: +39 06 0000 0000       from 15:00   until 11:00
`;

export const BOOKING_UK = `
Ваше бронювання в місті Краків підтверджено
Номер бронювання: 1234567890
Заїзд     вівторок, 5 січня 2027 р. (з 15:00)
Виїзд     вівторок, 12 січня 2027 р. (до 11:00)
Ви забронювали 7 ночей, 1 апартаменти
Розташування: ul. Przykładowa 5, 31-000 Kraków, Польща
Скасувати безкоштовно можна до 3 січня 2027 р.
Дата бронювання: 20 грудня 2026 р.
`;

export const AIRBNB = `
Your reservation is confirmed
You're going to Kraków!
Bright flat near the park
Entire home hosted by Jan
Check-in          Checkout
Tue, Jan 5        Tue, Jan 12
3:00 PM           11:00 AM
Address: Przykładowa 5, Kraków, Małopolskie 31-000, Poland
Airbnb Ireland UC, 8 Hanover Quay, Dublin 2, Ireland
`;

/** Туди й назад одним документом, рік один раз унизу, посередині Новий рік. */
export const NEW_YEAR = `
Автобус Львів - Краків - Львів
Туди: 28 грудня, 22:30
Назад: 3 січня, 09:00
Квиток дійсний лише з документом
`;

export const MAV = `
MÁV-START jegy
Érvényes: 2027.01.05.
2027.01.05. 06:25 Záhony -> Budapest-Nyugati 10:37 2. osztály
Fizetve: 2026.12.20.
`;

export const CFR = `
CFR Călători   Ticket Id: 0001234
05 ian. 2027   17:30   Chișinău       București Nord   06:45   06 ian. 2027
Emis la 20 dec. 2026
`;

export const CD = `
České dráhy, a.s.   Jízdenka
Přemyšl hl.n.     05.01.  19:36   NJ 406
Praha hl.n.       06.01.  05:56
Datum platby: 20.12.2026
`;

export const PKP = `
PKP Intercity   BILET
05.01 06:25   Przemyśl Główny -> Kraków Główny   05.01 10:05   2
Pociąg TLK 33100   Wagon 12   Miejsce 64
Data zakupu 20.12.2026 15:32
`;

export const GERMAN = `
Buchungsbestätigung
Hinfahrt: Lwiw - Berlin ZOB
Abfahrt Di., 5. Januar 2027, 18:30 Lwiw Busbahnhof
Ankunft Mi., 6. Januar 2027, 11:45 Berlin ZOB
Rückfahrt: Berlin ZOB - Lwiw
Abfahrt Di., 12. Januar 2027, 10:00 Berlin ZOB
Ankunft Mi., 13. Januar 2027, 06:15 Lwiw Busbahnhof
Gekauft am 20.12.2026
`;

export const HOME = `
FlixBus
Sun, 27 Dec 2026
21:00  Kraków MDA
Bus 1235 Direction Kyiv
10:30  Kyiv, Central Bus Station (28 Dec)
`;

/** Переліт із пересадкою туди й назад, одним рядком на відрізок. */
export const LUFTHANSA = `
Lufthansa   Passenger Receipt
Kovalenko, Olena Mrs     ABC123    2200000000001
LH1365   05Jan27   06:25   Krakow /KRK       Frankfurt /FRA
LH1122   05Jan27   10:55   Frankfurt /FRA    Madrid /MAD
LH1123   12Jan27   13:05   Madrid /MAD       Frankfurt /FRA
LH1366   12Jan27   21:15   Frankfurt /FRA    Krakow /KRK
Date of issue: 20Dec26
`;

export const FLYONE = `
FLYONE   Itinerary
5F 123   Chisinau RMO 05 Jan 2027 06:25        Milan Bergamo BGY 05 Jan 2027 08:15
5F 124   Milan Bergamo BGY 12 Jan 2027 09:00   Chisinau RMO 12 Jan 2027 12:45
`;

/** Картка квитка з Гаманця: назва, година, назва, година, а дата аж унизу. */
export const WALLET = `
Київ-Пасажирський
21:10
Відень Гол.
20:38
Дата відправлення
05.01.2027
Поїзд
749 К
Вагон/Місце
21/46
`;
