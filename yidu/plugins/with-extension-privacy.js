const fs = require('fs');
const path = require('path');
const plist = require('@expo/plist').default;
const { withXcodeProject } = require('expo/config-plugins');

const NAME = 'PrivacyInfo.xcprivacy';

/**
 * Віджет і «Поділитись» для App Store окремі програми, і кожна має сама сказати, навіщо читає спільні налаштування.
 * Expo кладе PrivacyInfo.xcprivacy лише в застосунок. Цей плагін кладе той самий файл і до розширень.
 *
 * У app.json стоїть найпершим: останнім виконується той, що записаний першим, а на той час усі розширення вже створено.
 */
module.exports = (config) =>
  withXcodeProject(config, (config) => {
    const project = config.modResults;
    const root = config.modRequest.platformProjectRoot;
    const targets = project.pbxNativeTargetSection();
    for (const [uuid, target] of Object.entries(targets)) {
      if (!String(target.productType).includes('app-extension')) continue;
      const folder = unquote(target.name);
      // Розширення самі нічого не збирають: вони лише читають те, що поклав застосунок.
      const info = { ...config.ios.privacyManifests, NSPrivacyCollectedDataTypes: [] };
      fs.writeFileSync(path.join(root, folder, NAME), plist.build(info));
      addResource(project, uuid, `${folder}/${NAME}`);
    }
    return config;
  });

const unquote = (text) => String(text).replace(/^"|"$/g, '');

function addResource(project, target, file) {
  const { objects } = project.hash.project;
  const phases = () => objects.PBXResourcesBuildPhase ?? {};
  const own = () => project.pbxNativeTargetSection()[target].buildPhases.find(({ value }) => phases()[value]);
  if (!own()) project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', target, 'app_extension', '""');
  const phase = phases()[own().value];
  const refs = project.pbxFileReferenceSection();
  if (Object.values(refs).some((one) => unquote(one.path) === file)) return;

  const [fileRef, uuid] = [project.generateUuid(), project.generateUuid()];
  refs[fileRef] = { isa: 'PBXFileReference', lastKnownFileType: 'text.xml', name: NAME, path: `"${file}"`, sourceTree: '"<group>"' };
  refs[`${fileRef}_comment`] = NAME;
  const main = project.getFirstProject().firstProject.mainGroup;
  project.getPBXGroupByKey(main).children.push({ value: fileRef, comment: NAME });
  project.addToPbxBuildFileSection({ uuid, fileRef, basename: NAME, group: 'Resources' });
  phase.files.push({ value: uuid, comment: `${NAME} in Resources` });
}
