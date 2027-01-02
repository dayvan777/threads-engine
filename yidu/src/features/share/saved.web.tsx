import { useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { IconButton } from '@/components/button';
import { T } from '@/components/text';
import { copyPicture, pictureUrl, type Shot } from '@/lib/picture';
import { showToast } from '@/state/overlay';
import { useTheme } from '@/theme';

/** Готова картинка на весь екран. Зберегти її вміє сам браузер, довгим натиском. */
export function SavedPicture({ shot, label, onClose }: { shot: Shot; label: string; onClose: () => void }) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const url = useMemo(() => pictureUrl(shot), [shot]);
  const copy = async () => {
    try {
      await copyPicture(shot);
      showToast('Картинку скопійовано. Встав її в чат');
    } catch {
      showToast('Браузер не дає копіювати картинки. Утримуй її пальцем');
    }
  };
  return (
    <Dialog label="Готова картинка" onClose={onClose}>
      <View style={{ padding: 20, gap: 16, backgroundColor: theme.paper, flexShrink: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <T v="h1" style={{ flex: 1 }}>
            Картинка готова
          </T>
          <IconButton icon="x" label="Закрити" keys="Esc" onPress={onClose} />
        </View>
        <T color={theme.sub}>Утримуй її пальцем або клацни правою кнопкою, щоб зберегти.</T>
        {url && (
          <img
            src={url}
            alt={label}
            style={{
              maxWidth: '100%',
              maxHeight: height * 0.56,
              objectFit: 'contain',
              margin: '0 auto',
              borderRadius: 18,
              display: 'block',
              WebkitTouchCallout: 'default',
              userSelect: 'auto',
            }}
          />
        )}
        <Button icon="copy" kind="secondary" label="Скопіювати картинку" onPress={copy} />
      </View>
    </Dialog>
  );
}
