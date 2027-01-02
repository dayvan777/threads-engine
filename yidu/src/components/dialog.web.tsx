import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { radius, time, useTheme } from '@/theme';
import { DialogContext } from './dialog-context';

type Props = {
  label: string;
  onClose: () => void;
  /** Компактне вікно по центру навіть на телефоні. */
  small?: boolean;
  children: ReactNode;
};

const FOCUSABLE = 'a[href],button:not([disabled]),input,textarea,select,[tabindex]:not([tabindex="-1"])';

/** Вікно для вебу: знизу на телефоні, по центру на великому екрані. Тримає фокус і закривається на Esc. */
export function Dialog({ label, onClose, small, children }: Props) {
  const theme = useTheme();
  const still = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const sheet = !small && width < 700;
  const box = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const closing = useRef(false);
  // Звідки відкрили. Питаємо ще до появи вікна: поле всередині може одразу забрати фокус собі.
  const [before] = useState(() => document.activeElement as HTMLElement | null);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
    setTimeout(onClose, still ? 0 : time.quick);
  };

  useEffect(() => {
    const node = box.current;
    const frame = requestAnimationFrame(() => setOpen(true));
    if (!node?.contains(document.activeElement)) node?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
      if (e.key !== 'Tab' || !node) return;
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === node)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey);
      before?.focus?.({ preventScroll: true });
    };
    // Вікно живе один цикл: відкрилось, закрилось.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hidden = sheet ? [{ translateY: still ? 0 : height }] : [{ translateY: still ? 0 : 12 }];
  return (
    <View
      style={{
        position: 'absolute',
        inset: 0,
        justifyContent: sheet ? 'flex-end' : 'center',
        alignItems: 'center',
        padding: sheet ? 0 : 16,
        zIndex: 10,
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: theme.scrim,
          opacity: open ? 1 : 0,
          transitionProperty: 'opacity',
          transitionDuration: time.base,
        }}
      >
        <Pressable accessible={false} tabIndex={-1} onPress={close} style={{ flex: 1, cursor: 'auto' }} />
      </Animated.View>
      <Animated.View
        ref={box as never}
        role="dialog"
        aria-modal
        aria-label={label}
        tabIndex={-1}
        style={{
          width: '100%',
          maxWidth: small ? 400 : 560,
          maxHeight: sheet ? '94%' : '92%',
          backgroundColor: theme.paper,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          borderBottomLeftRadius: sheet ? 0 : 28,
          borderBottomRightRadius: sheet ? 0 : 28,
          // Лінія зовні: всередині вона лягла б світлою смужкою навколо кольорової шапки.
          boxShadow: `0px 0px 0px 1px ${theme.line}`,
          overflow: 'hidden',
          outlineStyle: 'none' as never,
          opacity: open || sheet ? 1 : 0,
          transform: open ? [{ translateY: 0 }] : hidden,
          transitionProperty: ['transform', 'opacity'],
          transitionDuration: open ? time.slow : time.quick,
          transitionTimingFunction: open ? 'ease-out' : 'ease-in',
        }}
      >
        <DialogContext value={close}>{children}</DialogContext>
        {/* Поверх шапки: вона буває кольоровою, і смужка паперу над нею виглядала б помилкою. */}
        {sheet && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 7,
              alignSelf: 'center',
              width: 36,
              height: 5,
              borderRadius: radius.full,
              backgroundColor: theme.ink,
              opacity: 0.18,
            }}
          />
        )}
      </Animated.View>
    </View>
  );
}
