import { memo } from 'react';
import { emptyPatch, LAND_BOX, landArt, PATCH, patchArt } from '@/art/patch';
import type { CountryCode } from '@/data/countries';
import { useTheme } from '@/theme';
import { Picture } from './art';

type LandProps = { code: CountryCode | 'UA'; size: number; color?: Parameters<typeof landArt>[1] };

/** Силует країни, вирізаний із повсті. */
export const Land = memo(function Land({ code, size, color }: LandProps) {
  return <Picture art={landArt(code, color)} box={LAND_BOX} width={size} />;
});

/** Нашивка за країну. Поки там не були, на тканині лише крейдяний контур. */
export const CountryPatch = memo(function CountryPatch({
  code,
  size,
  empty,
  chalk,
}: {
  code: CountryCode;
  size: number;
  empty?: boolean;
  chalk?: string;
}) {
  const theme = useTheme();
  return (
    <Picture art={empty ? emptyPatch(code, chalk ?? (theme.dark ? '#5D6D8C' : '#8B9BB7')) : patchArt(code)} box={PATCH} width={size} />
  );
});
