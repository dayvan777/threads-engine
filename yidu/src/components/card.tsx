import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { type StyleProp, type TextStyle, View, type ViewStyle } from 'react-native';
import { current } from '@/lib/a11y';
import { EDGE, HIT, radius, useTheme } from '@/theme';
import { Icon, type IconName } from './icon';
import { Press } from './press';
import { T } from './text';
import { type Spool, Token } from './token';

/** Клапоть полотна з товщиною знизу. Без шва: шов мають лише речі, які натискаються. */
export function useCloth(): ViewStyle {
  const theme = useTheme();
  return {
    backgroundColor: theme.card,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    borderColor: theme.line,
    boxShadow: `0px ${EDGE - 1}px 0px ${theme.edge}`,
    marginBottom: EDGE - 1,
  };
}

/** Поверхня першого рівня: картка на лляному тлі. */
export function Card({ children, style, pad = 20 }: { children: ReactNode; style?: StyleProp<ViewStyle>; pad?: number }) {
  return <View style={[useCloth(), { padding: pad }, style]}>{children}</View>;
}

/** Список у картці: рядки розділені волосяними лініями. */
export function List({ children, inset = 20 }: { children: ReactNode; inset?: number }) {
  const theme = useTheme();
  const items = Children.toArray(children).filter(isValidElement);
  return (
    <Card pad={0} style={{ overflow: 'hidden' }}>
      {items.map((child, i) => (
        <Fragment key={child.key ?? i}>
          {i > 0 && <View style={{ height: 1.5, marginLeft: inset, backgroundColor: theme.line }} />}
          {child}
        </Fragment>
      ))}
    </Card>
  );
}

type RowProps = {
  title: string;
  subtitle?: string;
  /** Іконка зліва. */
  icon?: IconName;
  /** Та сама іконка на кольоровому клаптику. */
  tone?: Spool;
  lead?: ReactNode;
  /** Значення справа. */
  value?: string;
  trail?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  selected?: boolean;
};

export function Row({ title, subtitle, icon, tone, lead, value, trail, onPress, danger, selected, ...a11y }: RowProps) {
  const theme = useTheme();
  const color = danger ? theme.text.stop : theme.ink;
  const body = (
    <>
      {lead ?? (icon && (tone ? <Token icon={icon} color={tone} size={36} /> : <Icon name={icon} size={22} color={color} />))}
      <View style={{ flex: 1, gap: 2 }}>
        <T v="strong" color={color}>
          {title}
        </T>
        {subtitle && (
          <T v="small" color={theme.sub}>
            {subtitle}
          </T>
        )}
      </View>
      {value && (
        <T v="small" color={theme.sub} style={{ flexShrink: 0, maxWidth: '45%' }}>
          {value}
        </T>
      )}
      {trail}
      {onPress && !trail && !danger && <Icon name="caret-right" size={16} color={theme.faint} />}
    </>
  );
  const style: ViewStyle = {
    minHeight: HIT + 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: selected ? theme.fill : undefined,
  };
  if (!onPress) return <View style={style}>{body}</View>;
  return (
    <Press
      {...a11y}
      accessibilityLabel={a11y.accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(', ')}
      {...(selected === undefined ? null : current(selected))}
      onPress={onPress}
      row
      style={style}
    >
      {body}
    </Press>
  );
}

/** Посилання в тексті підкреслене стібками, як усе, що натискається. */
export const STITCHED: TextStyle = { textDecorationLine: 'underline', textDecorationStyle: 'dashed' };

/** Розділ екрана: заголовок, необов'язкова дія справа і вміст. */
export function Section({
  title,
  action,
  children,
  hint,
}: {
  title: string;
  hint?: string;
  action?: { label: string; onPress: () => void };
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="h2">{title}</T>
          {hint && (
            <T v="small" color={theme.sub}>
              {hint}
            </T>
          )}
        </View>
        {action && (
          <Press
            onPress={action.onPress}
            accessibilityLabel={action.label}
            style={{ minHeight: HIT, justifyContent: 'center', marginVertical: -8, marginRight: -8, paddingHorizontal: 8 }}
          >
            <T v="smallStrong" color={theme.text.go} style={STITCHED}>
              {action.label}
            </T>
          </Press>
        )}
      </View>
      {children}
    </View>
  );
}
