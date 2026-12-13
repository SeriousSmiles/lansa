const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
// Reuse the web RSVP question validation without loading the web application.
config.watchFolders = [
  ...new Set([
    ...(config.watchFolders || []),
    ...[
      'lib/events',
      'components/dashboard/portal',
      'components/feed',
      'components/mobile/employer',
      'components/mobile/app',
      'types',
    ].map((dir) => path.resolve(__dirname, '../src', dir)),
  ]),
];
module.exports = config;
