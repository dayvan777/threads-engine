import { Easing, FadeIn, FadeInDown, FadeOutDown, ReduceMotion } from 'react-native-reanimated';
import { time } from './tokens';

/** Поява: швидкий початок і м'яка зупинка. */
const LAND = Easing.bezier(0.33, 1, 0.68, 1);
/** Зникнення: рушає повільно й розганяється, щоб не затримувати погляд. */
const LEAVE = Easing.bezier(0.32, 0, 0.67, 0);

/** Новий крок або екран. */
export const appear = FadeIn.duration(time.slow).easing(LAND).reduceMotion(ReduceMotion.System);
/** Картка, яка виїжджає знизу поверх вмісту, і її зворотний шлях. */
export const rise = FadeInDown.duration(time.base).easing(LAND).reduceMotion(ReduceMotion.System);
export const sink = FadeOutDown.duration(time.quick).easing(LEAVE).reduceMotion(ReduceMotion.System);
