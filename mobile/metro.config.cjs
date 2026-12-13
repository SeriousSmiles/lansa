const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
// Reuse the web RSVP question validation without loading the web application.
config.watchFolders = [...new Set([...(config.watchFolders || []), path.resolve(__dirname, '../src/lib/events')])];
module.exports = config;
