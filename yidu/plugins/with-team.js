const { IOSConfig, withXcodeProject } = require('expo/config-plugins');

/**
 * Expo підписує командою з YIDU_TEAM_ID лише ті цілі, які на той час уже є, а «Поділитись» з'являється пізніше.
 * У app.json стоїть серед перших, тож виконується, коли є всі.
 */
module.exports = (config) =>
  withXcodeProject(config, (config) => {
    const team = config.ios.appleTeamId;
    if (team) IOSConfig.DevelopmentTeam.updateDevelopmentTeamForPbxproj(config.modResults, team);
    return config;
  });
