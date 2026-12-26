import { useState } from 'react';
import type { DraftKey, DraftOf } from '@/domain/drafts';
import { useStore } from './store';

/**
 * Поля форми, які не губляться: випадково закрита шторка відкриється з тим самим.
 * `keep: false` для того, що вже збережено: там правки до «Зберегти» живуть лише в самій формі.
 */
export function useDraft<K extends DraftKey>(key: K, blank: DraftOf[K], keep = true) {
  const keepDraft = useStore((s) => s.keepDraft);
  const [left] = useState(() => (keep ? useStore.getState().drafts[key]?.value : undefined));
  const [value, setValue] = useState<DraftOf[K]>(left ?? blank);
  const [restored, setRestored] = useState(left !== undefined);
  return {
    value,
    /** Поля повернулись із минулого разу. */
    restored,
    patch: (next: Partial<DraftOf[K]>) => {
      const full = { ...value, ...next };
      setValue(full);
      if (keep) keepDraft(key, full);
    },
    /** Почати з чистого аркуша. */
    clear: () => {
      setValue(blank);
      setRestored(false);
      keepDraft(key, null);
    },
    /** Збережено: чернетка більше не потрібна. */
    done: () => keep && keepDraft(key, null),
  };
}
