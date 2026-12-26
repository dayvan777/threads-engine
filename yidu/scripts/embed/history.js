const { createBrowserHistoryAdapter: create } = require('expo-router/build/global-state/browserHistoryAdapter.js');

/** За цією позначкою збірка перевіряє, що підміна спрацювала. */
exports.MARK = 'yidu-embed-history';

/** Записи в історії є, тому «Назад» закриває шторку, але адреса вікна лишається незмінною. */
exports.createBrowserHistoryAdapter = () => {
  const { apply, listen } = create();
  return {
    apply: (command) => apply('path' in command ? { ...command, path: undefined } : command),
    listen: (listener) => listen((change) => listener({ ...change, path: '/' })),
  };
};
