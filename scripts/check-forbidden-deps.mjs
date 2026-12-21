import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const FORBIDDEN = [
  /posthog/i,
  /firebase/i,
  /supabase/i,
  /admob/i,
  /expo-ads/i,
  /google-mobile-ads/i,
  /expo-camera/i,
  /expo-av/i,
  /expo-audio/i,
  /expo-microphone/i,
  /expo-video/i,
  /vision-camera/i,
  /react-native-purchases/i,
  /revenuecat/i,
  /in-app-purchases/i,
  /react-native-iap/i,
  /amplitude/i,
  /@segment/i,
  /mixpanel/i,
  /sentry/i,
  /onesignal/i,
  /applovin/i,
  /unity-ads/i,
  /ironsource/i,
];

const NAME_PHRASES = ['box of lies', 'lie detector', 'tiktok'];

export function findForbiddenDeps(manifest) {
  const names = [
    ...Object.keys(manifest.dependencies ?? {}),
    ...Object.keys(manifest.devDependencies ?? {}),
  ];
  return names.filter((name) => FORBIDDEN.some((pattern) => pattern.test(name)));
}

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

function assertFinder() {
  const hits = findForbiddenDeps({
    dependencies: { 'posthog-react-native': '1.0.0', expo: '58.0.0' },
    devDependencies: { 'expo-camera': '1.0.0' },
  });
  if (!hits.includes('posthog-react-native') || !hits.includes('expo-camera')) {
    fail(`Finder missed a forbidden package: ${hits.join(', ') || '(none)'}`);
  }
  const clean = findForbiddenDeps({ dependencies: { expo: '58.0.0', 'expo-haptics': '1.0.0' } });
  if (clean.length > 0) fail(`Finder flagged a safe package: ${clean.join(', ')}`);
}

function checkManifest(manifest) {
  const hits = findForbiddenDeps(manifest);
  if (hits.length > 0) fail(`Forbidden dependencies: ${hits.join(', ')}`);
}

function checkAppConfig(config) {
  const expo = config.expo ?? {};
  if (expo.name !== 'Fibwall') fail(`App name must be Fibwall, found ${expo.name}`);
  if (expo.ios?.bundleIdentifier !== 'com.biszaal.fibwall') {
    fail('iOS bundle id must be com.biszaal.fibwall');
  }
  if (expo.android?.package !== 'com.biszaal.fibwall') {
    fail('Android package must be com.biszaal.fibwall');
  }
  const blocked = expo.android?.blockedPermissions ?? [];
  for (const permission of [
    'android.permission.CAMERA',
    'android.permission.RECORD_AUDIO',
    'android.permission.READ_EXTERNAL_STORAGE',
    'android.permission.WRITE_EXTERNAL_STORAGE',
    'android.permission.SYSTEM_ALERT_WINDOW',
    'android.permission.DUMP',
  ]) {
    if (!blocked.includes(permission)) fail(`Android must block ${permission}`);
  }
  const plist = JSON.stringify(expo.ios?.infoPlist ?? {});
  if (/NSCameraUsageDescription|NSMicrophoneUsageDescription|NSPhotoLibraryUsageDescription/.test(plist)) {
    fail('iOS infoPlist must not request camera, microphone, or photo-library access');
  }
  const identity = `${expo.name} ${expo.slug} ${expo.scheme}`.toLocaleLowerCase('en-GB');
  for (const phrase of NAME_PHRASES) {
    if (identity.includes(phrase)) fail(`App identity contains forbidden phrase: ${phrase}`);
  }
}

assertFinder();
checkManifest(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')));
checkAppConfig(JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')));

if (process.exitCode) process.exit(process.exitCode);
console.log('Dependency and config checks passed');
