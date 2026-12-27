import { memo } from 'react';
import { LOGO, logoArt } from '@/art/logo';
import { THREAD as C } from '@/art/thread';
import { Picture } from './art';

const art = logoArt({ face: C.yellow, edge: C.yellowEdge, seam: '#9A6A05', button: C.white, buttonEdge: C.whiteEdge, thread: C.blue });

/** Слово «Їду», викроєне з жовтої повсті, з двома ґудзиками замість крапок. */
export const Logo = memo(function Logo({ width }: { width: number }) {
  return <Picture art={art} box={LOGO} width={width} label="Їду" />;
});
export const logoHeight = (width: number) => (width * LOGO.height) / LOGO.width;
