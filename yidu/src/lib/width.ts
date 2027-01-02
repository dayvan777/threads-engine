import { useCallback, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

/**
 * Виміряна ширина свого місця. Схований екран у браузері звітує про нуль:
 * тоді лишаємо останню справжню, інакше малюнки перешивались би на кожному перемиканні вкладок.
 */
export function useWidth(start = 0): [width: number, onLayout: (e: LayoutChangeEvent) => void] {
  const [width, setWidth] = useState(start);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const next = Math.floor(e.nativeEvent.layout.width);
    if (next > 0) setWidth(next);
  }, []);
  return [width, onLayout];
}
