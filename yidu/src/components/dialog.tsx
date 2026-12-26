import type { ReactNode } from 'react';

type Props = { label: string; onClose: () => void; small?: boolean; children: ReactNode };

/** На iOS вікна малює система: formSheet і Alert. */
export function Dialog({ children }: Props) {
  return <>{children}</>;
}
