// Малий калькулятор: скільки щонайменше можна бути поспіль, якщо відомо лише, скільки днів уже використано.
// Точніше рахує застосунок: він знає дати, тож бачить, коли старі дні повертаються.
const used = document.getElementById('used');
const LIMIT = 90;
const plural = (n, one, few, many) => {
  const [ten, hundred] = [n % 10, n % 100];
  if (ten === 1 && hundred !== 11) return one;
  return ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14) ? few : many;
};
const show = () => {
  const was = Number(used.value);
  const left = LIMIT - was;
  const sky = left === 0 ? 'stop' : left <= Number(used.dataset.warn) ? 'warn' : '';
  if (sky) document.documentElement.dataset.sky = sky;
  else delete document.documentElement.dataset.sky;
  document.querySelector('.answer').style.setProperty('--used', was);
  document.getElementById('was').textContent = `${was} ${plural(was, 'день', 'дні', 'днів')}`;
  for (const layer of document.querySelectorAll('.stitch span')) layer.textContent = left;
  const words = left === 0 ? 'днів: сьогодні в’їхати не можна' : `${plural(left, 'день', 'дні', 'днів')} поспіль точно є`;
  document.getElementById('words').textContent = words;
  used.setAttribute('aria-valuetext', `${was} ${plural(was, 'день', 'дні', 'днів')} позаду, лишилось ${left}`);
};
used.addEventListener('input', show);
show();
