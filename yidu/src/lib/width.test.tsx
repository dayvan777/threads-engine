import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { useWidth } from './width';

function Box({ start }: { start?: number }) {
  const [width, onLayout] = useWidth(start);
  return (
    <View testID="box" onLayout={onLayout}>
      <Text>{width}</Text>
    </View>
  );
}
const measure = (width: number) =>
  fireEvent(screen.getByTestId('box'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height: 10 } } });

it('ширина ціла і ніколи не більша за справжню: інакше дві картки поруч не вмістяться', async () => {
  await render(<Box />);
  expect(screen.getByText('0')).toBeTruthy();
  await measure(361.6);
  expect(screen.getByText('361')).toBeTruthy();
});

it('схований екран звітує про нуль, а ширина лишається справжня', async () => {
  await render(<Box start={320} />);
  await measure(300);
  await measure(0);
  expect(screen.getByText('300')).toBeTruthy();
});
