import type { ReactNode } from 'react';
import { FullWindowOverlay } from 'react-native-screens';

/** Шторку iOS показує поверх застосунку, тому те, що має бути над нею, малюється в окремому вікні. */
export function Above({ children }: { children: ReactNode }) {
  if (process.env.EXPO_OS !== 'ios') return children;
  return <FullWindowOverlay unstable_accessibilityContainerViewIsModal={false}>{children}</FullWindowOverlay>;
}
