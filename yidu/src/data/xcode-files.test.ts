/**
 * Віджети й «Поділитись» додають до проєкту Xcode різні плагіни Expo, і в кожного свій Info.plist.
 * Бібліотека `xcode` впізнає файл лише за назвою, тож без нашого плагіна обидва стають одним записом, і Xcode
 * такого проєкту не відкриває.
 */
const { separate } = require('../../plugins/with-separate-files');

const project = () => {
  let n = 0;
  const objects = {
    PBXFileReference: {
      plist: { isa: 'PBXFileReference', path: 'Info.plist' },
      plist_comment: 'Info.plist',
      swift: { isa: 'PBXFileReference', path: 'index.swift' },
      swift_comment: 'index.swift',
    },
    PBXGroup: {
      widgets: { isa: 'PBXGroup', path: 'Widgets', children: [{ value: 'plist', comment: 'Info.plist' }] },
      widgets_comment: 'Widgets',
      share: {
        isa: 'PBXGroup',
        path: 'share',
        children: [
          { value: 'plist', comment: 'Info.plist' },
          { value: 'swift', comment: 'index.swift' },
        ],
      },
      share_comment: 'share',
    },
  };
  return { hash: { project: { objects } }, generateUuid: () => `new${++n}` };
};

it('кожна тека має свій запис про файл з однаковою назвою', () => {
  const one = project();
  separate(one);
  const { PBXGroup: groups, PBXFileReference: files } = one.hash.project.objects as Record<string, any>;
  const own = groups.share.children[0];
  expect(groups.widgets.children).toEqual([{ value: 'plist', comment: 'Info.plist' }]);
  expect(own).toEqual({ value: 'new1', comment: 'Info.plist' });
  expect(files[own.value]).toEqual(files.plist);
  expect(files[`${own.value}_comment`]).toBe('Info.plist');
  expect(groups.share.children[1].value).toBe('swift');
});

it('удруге нічого не змінює', () => {
  const one = project();
  separate(one);
  const once = JSON.stringify(one.hash);
  separate(one);
  expect(JSON.stringify(one.hash)).toBe(once);
});
