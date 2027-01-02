import { Linking, View } from 'react-native';
import { showToast } from '@/state/overlay';
import { HIT, useTheme } from '@/theme';
import { Icon, type IconName } from './icon';
import { Press } from './press';
import { T } from './text';
import { type Spool, Token } from './token';

const WEB = process.env.EXPO_OS === 'web';

export const openLink = (url: string) =>
  Linking.openURL(url).catch(() => showToast('Не вдалося відкрити посилання. Перевір інтернет і спробуй ще раз'));

/** На вебі це справжнє посилання: видно адресу, працює середня кнопка миші. */
export const linkProps = (url: string): object => {
  if (!WEB) return { onPress: () => void openLink(url) };
  return url.startsWith('http') ? { href: url, hrefAttrs: { target: '_blank', rel: 'noopener noreferrer' } } : { href: url };
};

/** Рядок списку, який веде на інший сайт або в іншу програму. */
export function LinkRow({
  title,
  subtitle,
  icon,
  tone,
  url,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  /** Значок на кольоровому клаптику. */ tone?: Spool;
  url: string;
}) {
  const theme = useTheme();
  return (
    <Press
      {...linkProps(url)}
      accessibilityRole="link"
      accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')}
      row
      style={{ minHeight: HIT + 12, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 14 }}
    >
      {icon && (tone ? <Token icon={icon} color={tone} size={36} /> : <Icon name={icon} size={22} color={theme.ink} />)}
      <View style={{ flex: 1, gap: 2 }}>
        <T v="strong">{title}</T>
        {subtitle && (
          <T v="small" color={theme.sub}>
            {subtitle}
          </T>
        )}
      </View>
      {url.startsWith('http') && <Icon name="arrow-up-right" size={18} color={theme.faint} />}
    </Press>
  );
}

/** Дрібне посилання всередині тексту: джерело, докладніше. */
export function TextLink({ title, url }: { title: string; url: string }) {
  const theme = useTheme();
  return (
    <Press
      {...linkProps(url)}
      accessibilityRole="link"
      accessibilityLabel={title}
      hitSlop={12}
      feel={false}
      style={{ alignSelf: 'flex-start', minHeight: 24, justifyContent: 'center' }}
    >
      <T v="small" color={theme.sub} style={{ textDecorationLine: 'underline' }}>
        {title}
      </T>
    </Press>
  );
}
