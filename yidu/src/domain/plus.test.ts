import { canSew, regionStyles } from './plus';

describe('що належить «Їду Плюс», а що ні', () => {
  it('вишивка твого краю безкоштовна, хоч який край', () => {
    expect(canSew('poltava', 'Полтавщина', false)).toBe(true);
    expect(canSew('sloboda', 'Донеччина', false)).toBe(true);
    expect(canSew('naddnipro', 'Донеччина', false)).toBe(true);
  });
  it('перша вишивка відкрита всім, навіть без краю', () => {
    expect(canSew('naddnipro', null, false)).toBe(true);
    expect(canSew('kosmach', null, false)).toBe(false);
  });
  it('з Плюсом відкриті всі', () => expect(canSew('kosmach', null, true)).toBe(true));
  it('для Криму теми немає, тож вибір відкритий увесь: людина не винна, що ми ще не знайшли художника', () => {
    expect(regionStyles('Крим')).toEqual([]);
    expect(canSew('kosmach', 'Крим', false)).toBe(true);
  });
});
