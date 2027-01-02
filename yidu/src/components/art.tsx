import { memo, type Ref, useId } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Text } from 'react-native-svg';
import { type Art, isGroup, isWords, moveOf } from '@/art/shape';

type Box = { x: number; y: number; width: number; height: number };

function Piece({ art, id }: { art: Art; id: string }) {
  if (isGroup(art)) {
    const clip = art.clip ? `${id}c` : undefined;
    return (
      <>
        {clip && (
          <Defs>
            <ClipPath id={clip}>
              <Path d={art.clip} />
            </ClipPath>
          </Defs>
        )}
        <G transform={moveOf(art)} opacity={art.opacity} clipPath={clip && `url(#${clip})`}>
          {art.kids.map((kid, i) => (
            <Piece key={i} art={kid} id={`${id}-${i}`} />
          ))}
        </G>
      </>
    );
  }
  if (isWords(art))
    return (
      <Text
        x={art.x}
        y={art.y}
        fontSize={art.size}
        fontFamily={art.font}
        fill={art.fill}
        textAnchor={art.anchor}
        letterSpacing={art.spacing}
        opacity={art.opacity}
      >
        {art.text}
      </Text>
    );
  return (
    <Path
      d={art.d}
      fill={art.fill ?? 'none'}
      stroke={art.stroke}
      strokeWidth={art.stroke ? (art.width ?? 1) : undefined}
      strokeDasharray={art.dash?.join(' ')}
      strokeLinecap={art.cap ?? 'round'}
      strokeLinejoin="round"
      opacity={art.opacity}
    />
  );
}

type Props = {
  art: readonly Art[];
  box: Box;
  width: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
  /** Що прочитає VoiceOver. Без підпису малюнок для нього невидимий. */
  label?: string;
  /** Щоб зберегти малюнок картинкою. */
  ref?: Ref<Svg>;
};

/** Малюнок із даних `src/art`. Нерухомий: рухаються лише обгортки навколо нього. */
export const Picture = memo(function Picture({ art, box, width, height = (width * box.height) / box.width, style, label, ref }: Props) {
  // useId дає знаки, яких url(#…) не розуміє.
  const id = `a${useId().replace(/\W/g, '')}`;
  return (
    <Svg
      ref={ref}
      width={width}
      height={height}
      viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      style={style}
      {...(label ? { accessible: true, accessibilityRole: 'image', accessibilityLabel: label } : { 'aria-hidden': true })}
    >
      {art.map((piece, i) => (
        <Piece key={i} art={piece} id={`${id}-${i}`} />
      ))}
    </Svg>
  );
});
