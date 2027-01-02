/** Товари для App Store Connect: те, що там вводять руками. Ціни тут лише для створення, застосунок питає їх у самого App Store. */
module.exports = {
  /** Група підписок: рік і місяць у ній замінюють одне одного. */
  group: 'Їду Плюс',
  products: [
    {
      plan: 'year',
      id: 'app.yidu.plus.year',
      kind: 'Підписка на рік',
      usd: 8.99,
      name: 'Їду Плюс на рік',
      about: 'Усі вишивки, іконки й зручності в дорозі',
      family: true,
      trial: 'перший тиждень безкоштовно',
    },
    {
      plan: 'life',
      id: 'app.yidu.plus.lifetime',
      kind: 'Разова покупка (Non-Consumable)',
      usd: 19.99,
      name: 'Їду Плюс назавжди',
      about: 'Один платіж, без підписки',
      family: true,
    },
    {
      plan: 'month',
      id: 'app.yidu.plus.month',
      kind: 'Підписка на місяць',
      usd: 1.99,
      name: 'Їду Плюс на місяць',
      about: 'Те саме, лише на одну відпустку',
      family: true,
    },
  ],
};
