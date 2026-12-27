const fs = require('fs');
const path = require('path');
const plist = require('@expo/plist').default;
const { IOSConfig, withDangerousMod, withXcodeProject } = require('expo/config-plugins');

/** Так ціль віджета називає expo-widgets. */
const TARGET = 'ExpoWidgetsTarget';

/**
 * Віджет і Live Activity це окрема програма в тому ж пакеті: шрифтів застосунку вона не бачить.
 * expo-widgets їх туди не кладе, тож без цього плагіна iOS мовчки взяла б системний шрифт.
 *
 * `words`: у app.json значення параметра віджета може бути лише латиницею без пробілів, а iOS показує його людині як є.
 * І до назви налаштування expo-widgets дописує «Configuration». Тому у згенерованому Swift міняємо такі слова на звичайні.
 *
 * У app.json плагін має стояти перед expo-font і expo-widgets: останнім виконується той, що записаний першим.
 */
module.exports = function withWidgetFonts(config, { fonts, words = {} }) {
  const names = fonts.map((font) => path.basename(font));

  config = withDangerousMod(config, [
    'ios',
    (config) => {
      const file = path.join(config.modRequest.platformProjectRoot, TARGET, 'Info.plist');
      if (!fs.existsSync(file)) throw new Error(`with-widget-fonts: немає ${file}. Плагін має стояти в app.json перед expo-widgets.`);
      const info = plist.parse(fs.readFileSync(file, 'utf8'));
      info.UIAppFonts = [...new Set([...(info.UIAppFonts ?? []), ...names])];
      fs.writeFileSync(file, plist.build(info));
      sayWords(path.dirname(file), words);
      return config;
    },
  ]);

  return withXcodeProject(config, (config) => {
    const project = config.modResults;
    const { platformProjectRoot, projectRoot } = config.modRequest;
    const targets = project.pbxNativeTargetSection();
    const target = Object.keys(targets).find((key) => unquote(targets[key].name) === TARGET);
    if (!target) throw new Error(`with-widget-fonts: у проєкті немає цілі ${TARGET}. Плагін має стояти в app.json перед expo-widgets.`);

    IOSConfig.XcodeUtils.ensureGroupRecursively(project, 'Resources');
    const phase = resourcesOf(project, target);
    const buildFiles = project.pbxBuildFileSection();
    for (const font of fonts) {
      const fileRef = fontRef(project, path.relative(platformProjectRoot, path.resolve(projectRoot, font)));
      if (phase.files.some(({ value }) => buildFiles[value]?.fileRef === fileRef)) continue;
      const file = { uuid: project.generateUuid(), fileRef, target, basename: path.basename(font), group: 'Resources' };
      project.addToPbxBuildFileSection(file);
      phase.files.push({ value: file.uuid, comment: `${file.basename} in Resources` });
    }
    return config;
  });
};

/** Замінює лише цілі рядкові значення: "Auto", але не "Autobus". */
function sayWords(folder, words) {
  for (const name of fs.readdirSync(folder).filter((one) => one.endsWith('.swift'))) {
    const file = path.join(folder, name);
    const before = fs.readFileSync(file, 'utf8');
    const after = Object.entries(words).reduce((text, [from, to]) => text.split(JSON.stringify(from)).join(JSON.stringify(to)), before);
    if (after !== before) fs.writeFileSync(file, after);
  }
}

const unquote = (text) => (typeof text === 'string' ? text.replace(/^"|"$/g, '') : text);

/** Список ресурсів саме цієї цілі: без нього файли в пакет віджета не копіюються. */
function resourcesOf(project, target) {
  const phases = () => project.hash.project.objects.PBXResourcesBuildPhase ?? {};
  const own = () => project.pbxNativeTargetSection()[target].buildPhases.find(({ value }) => phases()[value]);
  if (!own()) project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', target, 'app_extension', '""');
  return phases()[own().value];
}

/** Файл у проєкті вже є, якщо його додав expo-font для самого застосунку. */
function fontRef(project, filepath) {
  const find = () => {
    const refs = project.pbxFileReferenceSection();
    return Object.keys(refs).find((key) => path.basename(unquote(refs[key].path) ?? '') === path.basename(filepath));
  };
  if (!find()) IOSConfig.XcodeUtils.addResourceFileToGroup({ filepath, groupName: 'Resources', project, isBuildFile: false });
  return find();
}
