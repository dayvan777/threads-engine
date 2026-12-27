import { forgetZones } from './auto';
import { resetKin } from './kin';
import { setLiveKey } from './live';
import { useStore } from './store';
import { forgetDevice } from './waits';

/** «Стерти всі дані»: разом із тим, що лежить окремо. Зв'язка ключів iPhone пережила б навіть видалення застосунку. */
export async function eraseAll(): Promise<void> {
  useStore.getState().reset();
  await Promise.all([resetKin(), setLiveKey(null), forgetDevice(), forgetZones()]);
}
