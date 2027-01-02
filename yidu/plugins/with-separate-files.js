const { withXcodeProject } = require('expo/config-plugins');

/**
 * Плагіни `expo-widgets` і `expo-sharing` кладуть у свої теки по файлу Info.plist, а бібліотека `xcode` впізнає файл
 * лише за назвою й записує обидва як один. Такого проєкту Xcode не відкриває: «is a member of more than one group».
 * Тут кожна тека дістає власний запис.
 *
 * У app.json стоїть перед обома: що записано раніше, те виконується пізніше.
 */
module.exports = (config) =>
  withXcodeProject(config, (config) => {
    separate(config.modResults);
    return config;
  });

function separate(project) {
  const { PBXGroup: groups, PBXFileReference: files } = project.hash.project.objects;
  const taken = new Set();
  for (const [key, group] of Object.entries(groups)) {
    if (key.endsWith('_comment')) continue;
    for (const child of group.children) {
      if (!files[child.value]) continue;
      if (taken.has(child.value)) {
        const uuid = project.generateUuid();
        files[uuid] = { ...files[child.value] };
        files[`${uuid}_comment`] = files[`${child.value}_comment`];
        child.value = uuid;
      }
      taken.add(child.value);
    }
  }
}
module.exports.separate = separate;
