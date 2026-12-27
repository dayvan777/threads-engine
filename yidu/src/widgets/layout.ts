// Відносні шляхи навмисно: Xcode збирає віджет окремо і псевдонім @/ там не працює.
import code from './place.json';
import { Draw } from './swiftui';
import { TABLES } from './tables';

/**
 * Функція з директивою 'widget' стає рядком і виконується окремо від застосунку: імпортів там немає.
 * Тому все, що їй потрібно, вшиваємо в сам рядок замість міток '@painter', '@tables' і '@draw'.
 */
export function whole<F>(layout: F): F {
  const parts: Record<string, string> = { painter: code.painter, tables: JSON.stringify(TABLES), draw: String(Draw) };
  return String(layout).replace(/(['"`])@(painter|tables|draw)\1/g, (_, __, name: string) => `(${parts[name]})`) as F;
}
