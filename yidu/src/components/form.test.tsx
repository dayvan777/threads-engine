import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { DeviceEventEmitter, ScrollView, StyleSheet, View } from 'react-native';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useStore } from '@/state/store';
import { Input } from './controls';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

type Node = { type: string; props: Record<string, unknown>; children: (Node | string)[] | null };
const tree = () => [screen.toJSON()].flat() as unknown as Node[];
/** Усі вузли, які підходять, разом із шляхом до них від кореня. */
const find = (fits: (node: Node) => boolean, nodes: (Node | string)[] = tree(), path: Node[] = []): Node[][] =>
  nodes.flatMap((node) =>
    typeof node === 'string' ? [] : [...(fits(node) ? [[...path, node]] : []), ...find(fits, node.children ?? [], [...path, node])],
  );
const isField = (node: Node) => node.type === 'TextInput';

const open = async (path: string) => {
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
  await renderRouter('./src/app', { initialUrl: path });
};

describe('поле з помилкою', () => {
  const order = () =>
    find((n) => isField(n) || (n.children ?? []).some((c) => typeof c === 'string')).map((path) => {
      const node = path[path.length - 1];
      return isField(node) ? 'поле' : (node.children ?? []).join('');
    });

  it('причина стоїть над полем: під ним її закрила б клавіатура', async () => {
    await render(<Input label="Діє до" value="31.02.2030" error="Такої дати немає." hint="Лише цифри." />);
    expect(order()).toEqual(['Діє до', 'Такої дати немає.', 'поле', 'Лише цифри.']);
  });

  it('VoiceOver читає причину разом із полем', async () => {
    const app = await render(<Input label="Діє до" value="" hint="Лише цифри." />);
    expect(screen.getByLabelText('Діє до').props.accessibilityHint).toBe('Лише цифри.');
    await app.rerender(<Input label="Діє до" value="31.02.2030" error="Такої дати немає." hint="Лише цифри." />);
    expect(screen.getByLabelText('Діє до').props.accessibilityHint).toBe('Такої дати немає. Лише цифри.');
  });
});

describe('клавіатура', () => {
  it('у цифрової є «Готово»: власної клавіші, яка її ховає, вона не має', async () => {
    await open('/traveler?id=olena');
    await fireEvent.press(screen.getByRole('radio', { name: /^Тимчасовий захист/ }));
    const dates = find((n) => isField(n) && n.props.keyboardType === 'number-pad').map((path) => path[path.length - 1]);
    expect(dates).toHaveLength(4);
    for (const field of dates) expect(field.props.inputAccessoryViewButtonLabel).toBe('Готово');
  });

  it.each(['/traveler', '/settings'])('на %s місце під неї лишає система, а змах униз її ховає', async (path) => {
    await open(path);
    const fields = find(isField);
    expect(fields.length).toBeGreaterThan(0);
    for (const field of fields) {
      const scroll = field.filter((n) => n.type === 'RCTScrollView').pop();
      expect(scroll?.props).toMatchObject({ automaticallyAdjustKeyboardInsets: true, keyboardDismissMode: 'interactive' });
    }
  });

  it('у шторці кнопка збереження не наїжджає на поле, в якому друкують', async () => {
    await open('/traveler');
    for (const box of screen.root!.queryAll((n) => typeof n.props.onLayout === 'function'))
      await fireEvent(box, 'layout', { persist() {}, nativeEvent: { layout: { x: 0, y: 0, width: 402, height: 800 } } });
    const room = () =>
      find(isField)[0].map((n) => (StyleSheet.flatten(n.props.style as object) as { paddingBottom?: number } | undefined)?.paddingBottom);
    const before = room();
    await act(async () => {
      DeviceEventEmitter.emit('keyboardWillShow', {
        duration: 0,
        easing: 'keyboard',
        endCoordinates: { screenX: 0, screenY: 500, width: 402, height: 374 },
      });
    });
    expect(room()).toEqual(before);
  });
});

describe('те, на що треба глянути, саме піднімається на екран', () => {
  const list = ScrollView.prototype as unknown as { scrollTo: jest.Mock; getInnerViewRef: jest.Mock };
  const view = View.prototype as unknown as { measureLayout: jest.Mock };
  beforeEach(() => {
    list.scrollTo.mockClear();
    list.getInnerViewRef.mockReturnValue({});
    view.measureLayout.mockImplementation((_content: unknown, done: (x: number, y: number) => void) => done(0, 340));
  });
  afterEach(() => {
    list.getInnerViewRef.mockReset();
    view.measureLayout.mockReset();
  });

  it('пошук країни: під полем одразу видно знайдене', async () => {
    await open('/trip');
    await fireEvent.press(screen.getByRole('button', { name: 'Інша' }));
    expect(list.scrollTo).toHaveBeenLastCalledWith({ y: 324, animated: true });
  });

  it('календар, коли без дат не зберегти, і вдруге теж', async () => {
    await open('/trip');
    const save = screen.getByRole('button', { name: 'Зберегти поїздку' });
    await fireEvent.press(save);
    expect(screen.getByText(/Вибери в календарі/)).toBeTruthy();
    expect(list.scrollTo).toHaveBeenCalledTimes(1);
    await fireEvent.press(save);
    expect(list.scrollTo).toHaveBeenCalledTimes(2);
  });
});
