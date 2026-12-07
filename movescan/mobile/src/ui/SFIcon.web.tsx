import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { colors } from "~/theme";
import type { SymbolName } from "./symbols";

type Weight = "regular" | "medium" | "semibold" | "bold";

/** Outlines drawn to sit where the SF Symbol sits on iOS (same names, same optical size). */
const PATHS: Record<SymbolName, (stroke: number) => ReactNode> = {
  shippingbox: () => (
    <>
      <Path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z" />
      <Path d="M3.5 7.5L12 12l8.5-4.5M12 12v9" />
    </>
  ),
  "list.bullet": () => (
    <>
      <Path d="M9 6.5h11M9 12h11M9 17.5h11" />
      <Circle cx={4.6} cy={6.5} r={0.6} fill="currentColor" />
      <Circle cx={4.6} cy={12} r={0.6} fill="currentColor" />
      <Circle cx={4.6} cy={17.5} r={0.6} fill="currentColor" />
    </>
  ),
  "person.2": () => (
    <>
      <Circle cx={9} cy={8} r={3.2} />
      <Path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5" />
      <Circle cx={17} cy={9} r={2.6} />
      <Path d="M16.5 14.2c2.3.1 4 1.5 4.5 4.3" />
    </>
  ),
  viewfinder: () => (
    <>
      <Path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
      <Circle cx={12} cy={12} r={3} />
    </>
  ),
  "square.and.arrow.up": () => (
    <>
      <Path d="M12 3v12M8 7l4-4 4 4" />
      <Path d="M6 11H5.5A1.5 1.5 0 0 0 4 12.5v7A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H18" />
    </>
  ),
  ellipsis: () => (
    <>
      <Circle cx={5} cy={12} r={1.9} fill="currentColor" stroke="none" />
      <Circle cx={12} cy={12} r={1.9} fill="currentColor" stroke="none" />
      <Circle cx={19} cy={12} r={1.9} fill="currentColor" stroke="none" />
    </>
  ),
  magnifyingglass: () => (
    <>
      <Circle cx={10.5} cy={10.5} r={6} />
      <Path d="M15 15l5 5" />
    </>
  ),
  plus: () => <Path d="M12 5v14M5 12h14" />,
  minus: () => <Path d="M5 12h14" />,
  xmark: () => <Path d="M6 6l12 12M18 6L6 18" />,
  checkmark: () => <Path d="M5 12.5l4.5 4.5L19 7.5" />,
  "chevron.right": () => <Path d="M9 5l7 7-7 7" />,
  "lock.fill": () => (
    <>
      <Rect x={5} y={10.5} width={14} height={10} rx={2.2} fill="currentColor" />
      <Path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  "camera.fill": () => (
    <>
      <Path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" fill="currentColor" />
      <Circle cx={12} cy={12.8} r={3.4} stroke="#151413" fill="currentColor" />
    </>
  ),
  "questionmark.circle": () => (
    <>
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4" />
      <Circle cx={12} cy={16.8} r={0.5} fill="currentColor" />
    </>
  ),
  "doc.text": () => (
    <>
      <Path d="M7 3h7l5 5v11.5A1.5 1.5 0 0 1 17.5 21h-10A1.5 1.5 0 0 1 6 19.5v-15A1.5 1.5 0 0 1 7.5 3z" />
      <Path d="M14 3v5h5M9 13h6M9 16.5h6" />
    </>
  ),
  calendar: () => (
    <>
      <Rect x={4} y={5} width={16} height={15} rx={2.5} />
      <Path d="M4 9.5h16M8.5 3v4M15.5 3v4" />
    </>
  ),
  "photo.on.rectangle": () => (
    <>
      <Rect x={3} y={6} width={15} height={13} rx={2} />
      <Path d="M7 3h11a3 3 0 0 1 3 3v9" />
      <Path d="M3 16l4-4 4 4 2-2 5 5" />
    </>
  ),
  "flashlight.on.fill": () => (
    <>
      <Path d="M8 3h8v4l-2 3v10a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V10L8 7z" fill="currentColor" />
    </>
  ),
  trash: () => <Path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4l1-13" />,
  pencil: () => <Path d="M14.5 5.5l4 4M4 20l1-4.5L15.5 5a1.4 1.4 0 0 1 2 0l1.5 1.5a1.4 1.4 0 0 1 0 2L8.5 19z" />,
  "arrow.right.arrow.left": () => <Path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" />,
  "checkmark.circle": () => (
    <>
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M8 12.3l2.8 2.8L16.2 9.6" />
    </>
  ),
  "arrow.counterclockwise": () => <Path d="M5 12a7 7 0 1 0 2.1-5M5 4v4h4" />,
  "chevron.left": () => <Path d="M15 5l-7 7 7 7" />,
  shield: () => <Path d="M12 3.2l7 2.6v5.6c0 4.4-2.9 7.8-7 9.4-4.1-1.6-7-5-7-9.4V5.8z" />,
  mappin: () => (
    <>
      <Path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z" />
      <Circle cx={12} cy={10} r={2.3} />
    </>
  ),
};

const STROKE: Record<Weight, number> = { regular: 1.7, medium: 1.95, semibold: 2.2, bold: 2.5 };

/** Web stand-in for the SF Symbol: same name, size and colour, drawn as an outline. */
export function SFIcon({ name, size = 20, color = colors.ink, weight = "medium", style }: {
  name: SymbolName;
  size?: number;
  color?: string;
  weight?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const stroke = STROKE[(weight as Weight) in STROKE ? (weight as Weight) : "medium"];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} color={color} strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" style={style as never} accessible={false}>
      {PATHS[name](stroke)}
    </Svg>
  );
}
