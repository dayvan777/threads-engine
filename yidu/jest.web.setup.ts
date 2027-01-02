/** У jsdom немає matchMedia, а за ним анімації питають про «Зменшити рух». */
window.matchMedia ??= (media: string) =>
  ({ media, matches: false, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false }) as MediaQueryList;

/** У jsdom немає `Blob.text`, хоч у браузерах він є з 2020 року. */
Blob.prototype.text ??= function (this: Blob) {
  return new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result));
    reader.onerror = () => fail(reader.error);
    reader.readAsText(this);
  });
};
