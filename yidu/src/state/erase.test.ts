import { setZones } from '@/lib/fences';
import { today } from '@/lib/dates';
import { useAuto } from './auto';
import { demoData } from './demo';
import { eraseAll } from './erase';
import { useStore } from './store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
jest.mock('@/lib/fences', () => ({ FENCES: true, setZones: jest.fn(async () => true) }));

it('«Стерти всі дані» забуває й пункти, біля яких людина бувала', async () => {
  useStore.setState({ ...demoData(today()), onboarded: true, ready: true });
  useAuto.setState({ zones: ['krakivets-korczowa'] });
  await eraseAll();
  expect(useStore.getState().trips).toEqual([]);
  expect(setZones).toHaveBeenCalledWith([]);
  expect(useAuto.getState().zones).toEqual([]);
});
