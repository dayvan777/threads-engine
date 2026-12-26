import Svg, { Path } from 'react-native-svg';
import { light } from '@/theme/tokens';

/** Літера «Ї» з іконки застосунку, поле 1024×1024: те саме, що assets/images/icon.svg. */
const LETTER =
  'M621 -527Q502 -533 445 -534V-192Q503 -193 621 -199V0H40V-199Q155 -193 215 -192V-534Q155 -533 40 -527V-726H621ZM186 -836Q186 -862 205 -881Q224 -900 251 -900Q277 -900 296 -881Q315 -862 315 -836Q315 -809 296 -790Q277 -771 251 -771Q224 -771 205 -790Q186 -809 186 -836ZM347 -836Q347 -862 366 -881Q385 -900 412 -900Q438 -900 457 -881Q476 -862 476 -836Q476 -809 457 -790Q438 -771 412 -771Q385 -771 366 -790Q347 -809 347 -836Z';

/** Іконка Їду, як на початковому екрані телефона. */
export function AppIcon({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" style={{ borderRadius: size * 0.235, backgroundColor: light.dot.go }}>
      <Path d={LETTER} fill={light.ink} transform="translate(254.94 850) scale(0.7778)" />
    </Svg>
  );
}
