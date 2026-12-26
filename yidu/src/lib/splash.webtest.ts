import { hideSplash } from './splash';

test('заставка зі сторінки зникає, щойно застосунок готовий, і вдруге прибирати вже нічого', () => {
  document.body.innerHTML = '<div id="root"></div><div id="splash"></div>';
  hideSplash();
  expect(document.getElementById('splash')).toBeNull();
  expect(hideSplash).not.toThrow();
});
