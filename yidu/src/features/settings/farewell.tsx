import { useState } from 'react';
import { View } from 'react-native';
import app from '../../../app.json';
import { Bubble } from '@/components/bubble';
import { Logo } from '@/components/logo';
import { Press } from '@/components/press';
import { Scene } from '@/components/scene';
import { Stork } from '@/components/stork';
import { T } from '@/components/text';
import { nextPhrase, PHRASES } from '@/data/phrases';
import { useWidth } from '@/lib/width';
import { radius, useTheme } from '@/theme';

const HEIGHT = 300;
const KLEK = 128;

/** Кінець налаштувань: пагорб, Клек і його приказки. Можна просто потикати. */
export function Farewell() {
  const theme = useTheme();
  const { bg, sub } = theme.field.go;
  const [width, onLayout] = useWidth();
  const [at, setAt] = useState(0);
  return (
    <View
      onLayout={onLayout}
      style={{ height: HEIGHT, borderRadius: radius.xl, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: bg }}
    >
      {width > 0 && <Scene colors={theme.scene.go} width={width} />}
      <View
        style={{ paddingHorizontal: 22, paddingTop: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}
      >
        <Logo width={104} />
        <T v="small" color={sub}>{`Версія ${app.expo.version}`}</T>
      </View>
      <Press
        feel="clack"
        accessibilityLabel="Спитати Клека"
        onPress={() => setAt(nextPhrase)}
        scale={0.99}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 96 }}
      >
        <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 22, right: 22, bottom: KLEK + 22 }}>
          <Bubble style={{ alignSelf: 'flex-start' }}>{PHRASES[at]}</Bubble>
        </View>
        <View style={{ position: 'absolute', left: 18, bottom: 6 }}>
          <Stork size={KLEK} mood="talk" cheer={at} />
        </View>
      </Press>
    </View>
  );
}
