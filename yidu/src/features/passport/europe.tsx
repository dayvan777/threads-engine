import { router } from 'expo-router';
import { memo, useMemo, useState } from 'react';
import { View } from 'react-native';
import { mapArt } from '@/art/map';
import { Picture } from '@/components/art';
import { Button } from '@/components/button';
import { Card, Section } from '@/components/card';
import { CountryPatch } from '@/components/land';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { COUNTRIES, type CountryCode } from '@/data/countries';
import type { Place } from '@/domain/passport';
import { days, plural } from '@/lib/uk';
import { useTheme } from '@/theme';

/** Мапа обрізана знизу й зверху: порожнє море місця не варте. */
export const MAP_BOX = { x: 40, y: 60, width: 920, height: 790 } as const;

/** Мапа з повсті: де вже був, там кольоровий клапоть. */
export const FeltMap = memo(function FeltMap({ been, width }: { been: readonly CountryCode[]; width: number }) {
  const theme = useTheme();
  const art = useMemo(() => mapArt(been, theme.dark), [been, theme.dark]);
  return <Picture art={art} box={MAP_BOX} width={width} />;
});

/** Скільки порожніх місць показати поруч із нашивками, щоб було видно, що далі. */
const ROW = 4;

/** «Моя Європа»: мапа і нашивки країн. Порожні чекають на свою поїздку. */
export function Europe({ places }: { places: readonly Place[] }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [all, setAll] = useState(false);
  const been = useMemo(() => places.map((p) => p.code), [places]);
  const rest = COUNTRIES.filter((c) => !been.includes(c.code)).map((c) => c.code);
  const fill = (Math.ceil((been.length + 1) / ROW) + (been.length < 5 ? 1 : 0)) * ROW - been.length;
  const cell = width ? (width - 32) / ROW : 0;
  return (
    <Section
      title="Моя Європа"
      hint={
        been.length
          ? `${been.length} ${plural(been.length, 'країна', 'країни', 'країн')} з ${COUNTRIES.length}`
          : 'Нашивка за кожну країну, де ти був чи була'
      }
    >
      <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
        <Card pad={0} style={{ overflow: 'hidden' }}>
          {width > 0 && (
            <View style={{ backgroundColor: theme.dark ? '#101A30' : '#D6E4F8' }}>
              <FeltMap been={been} width={width - 3} />
            </View>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, paddingTop: 16, paddingBottom: 12 }}>
            {cell > 0 &&
              [...places, ...(all ? rest : rest.slice(0, fill))].map((p) =>
                typeof p === 'string' ? (
                  <Badge key={p} code={p} width={cell} />
                ) : (
                  <Badge key={p.code} code={p.code} place={p} width={cell} />
                ),
              )}
          </View>
          {rest.length > fill && (
            <Button
              kind="plain"
              size="s"
              label={all ? 'Згорнути' : `Показати всі ${COUNTRIES.length}`}
              onPress={() => setAll(!all)}
              style={{ alignSelf: 'center', marginBottom: 10 }}
            />
          )}
        </Card>
      </View>
    </Section>
  );
}

function Badge({ code, place, width }: { code: CountryCode; place?: Place; width: number }) {
  const theme = useTheme();
  const { name } = COUNTRIES.find((c) => c.code === code)!;
  return (
    <Press
      onPress={() => router.push(`/country/${code}`)}
      feel="tick"
      scale={0.93}
      accessibilityLabel={place ? `${name}, ${days(place.days)}` : `${name}, ще не було`}
      style={{ width, alignItems: 'center', paddingVertical: 8, gap: 4 }}
    >
      <CountryPatch code={code} size={Math.min(74, width - 14)} empty={!place} />
      <T
        v="metaStrong"
        color={place ? theme.ink : theme.sub}
        center
        numberOfLines={1}
        maxFontSizeMultiplier={1.15}
        style={{ letterSpacing: 0 }}
      >
        {name}
      </T>
    </Press>
  );
}
