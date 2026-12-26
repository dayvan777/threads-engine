import { View } from 'react-native';
import { useOverlay } from '@/state/overlay';
import { Button } from './button';
import { Dialog } from './dialog';
import { T } from './text';
import { useTheme } from '@/theme';

/** Діалог для вебу. На iOS askConfirm показує системний Alert, і сюди нічого не потрапляє. */
export function ConfirmHost() {
  const theme = useTheme();
  const confirm = useOverlay((s) => s.confirm);
  if (!confirm) return null;
  const close = () => useOverlay.setState({ confirm: null });
  return (
    <Dialog label={confirm.title} onClose={close} small>
      <View style={{ padding: 24, gap: 8 }}>
        <T v="h2">{confirm.title}</T>
        <T color={theme.sub}>{confirm.message}</T>
        <View style={{ gap: 8, marginTop: 16 }}>
          <Button label="Скасувати" onPress={close} />
          <Button
            kind="danger"
            label={confirm.action}
            onPress={() => {
              close();
              confirm.onConfirm();
            }}
          />
        </View>
      </View>
    </Dialog>
  );
}
