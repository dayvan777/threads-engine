# TestFlight і Xcode

Потрібні два акаунти: Apple Developer Program (99 $ на рік) і безкоштовний [Expo](https://expo.dev/signup). Паролі вводь лише у вікнах самих сервісів.

## Найкоротший шлях: TestFlight без Xcode

Збирає сервер Expo, тож годиться будь-який комп'ютер із Node 22.

```sh
git clone https://github.com/dayvan777/threads-engine.git
cd threads-engine/yidu
npm install
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build -p ios --profile production --auto-submit
```

`init` запише в `app.json` номер проєкту: збережи цю зміну в git. Перша збірка попросить увійти в Apple, сама створить сертифікати, ідентифікатори `app.yidu.ios` і `app.yidu.ios.widgets`, спільну групу `group.app.yidu.ios` і сторінку в App Store Connect. На все кажи «Yes». Після цього збірка з'явиться в App Store Connect, вкладка TestFlight, коли Apple її обробить.

1. TestFlight, «Internal Testing», плюс, додай себе. Внутрішнім тестувальникам (до 100) перевірка Apple не потрібна.
2. Постав на iPhone застосунок TestFlight і прийми запрошення.
3. Для друзів: «External Testing» і публічне посилання. Перед ним Apple коротко перевіряє збірку.

Нова версія це та сама остання команда: номер збірки росте сам.

## Xcode: відкрити й запустити на своєму iPhone

Mac із Xcode 26 або новішим і CocoaPods.

```sh
npx expo prebuild -p ios
xed ios
```

У Xcode для кожної цілі (застосунок, віджет, «Поділитись») вкладка «Signing & Capabilities», вибери свою Team. Під'єднай iPhone, вибери його вгорі й натисни ▶. Код JavaScript віддає Metro: у сусідньому вікні запусти `npx expo start`. Щоб застосунок жив без комп'ютера, у схемі постав Release.

Тека `ios` генерується з `app.json` і не лежить у git: правки, зроблені в самому Xcode, зітре наступний `prebuild`. Сталі зміни роби в `app.json`, `plugins` і `modules`.

## Швидко глянути без збірки

`npx expo start` і [Expo Go](https://apps.apple.com/us/app/expo-go/id982107779) на iPhone. Працює все, крім віджетів, Live Activity, покупок, іконок, геозон і «Поділитись».
