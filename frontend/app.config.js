const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const nextAndroid = { ...(config.android || {}) };
  const nextIos = { ...(config.ios || {}) };

  const androidGoogleServices = path.resolve(__dirname, 'google-services.json');
  if (process.env.GOOGLE_SERVICES_JSON) {
    nextAndroid.googleServicesFile = process.env.GOOGLE_SERVICES_JSON;
  } else if (fs.existsSync(androidGoogleServices)) {
    nextAndroid.googleServicesFile = './google-services.json';
  }

  const iosGoogleServices = path.resolve(__dirname, 'GoogleService-Info.plist');
  if (process.env.GOOGLE_SERVICE_INFO_PLIST) {
    nextIos.googleServicesFile = process.env.GOOGLE_SERVICE_INFO_PLIST;
  } else if (fs.existsSync(iosGoogleServices)) {
    nextIos.googleServicesFile = './GoogleService-Info.plist';
  }

  return {
    ...config,
    android: nextAndroid,
    ios: nextIos,
  };
};
