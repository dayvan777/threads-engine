import { inLine } from './checkpoint';

describe('машини перед шлагбаумом', () => {
  it('черга видна завжди, навіть коли вона коротка', () => {
    expect(inLine(0, 300)).toBe(1);
    expect(inLine(24, 300)).toBe(1);
    expect(inLine(25, 300)).toBe(2);
  });

  it('росте з часом, але не довша за дорогу', () => {
    expect(inLine(100, 300)).toBe(5);
    expect(inLine(1000, 300)).toBe(5);
    expect(inLine(1000, 110)).toBe(2);
  });

  it('зовсім вузька дорога вміщає хоч одну', () => expect(inLine(60, 10)).toBe(1));
});
