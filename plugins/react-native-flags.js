/**
 * React Native feature flags metri sets on Android, in `MainApplication.onCreate` right after
 * `loadReactNative(this)` has loaded the release channel's own (Stable).
 *
 * Why (Sentry METRI-MOBILE-B, 1.28.0, 2026-12-03): a SIGSEGV in `ShadowTreeRegistry::enumerate`
 * under `FabricUIManagerBinding::findNextFocusableElement`. Each time a text field connects to the
 * keyboard (a tap on it, the window regaining focus after a sheet, a dialog or the share sheet, a
 * prop that restarts the input), Android's `TextView.onCreateInputConnection` runs `focusSearch`
 * down and up to offer the keyboard's next/previous, and every React Native scroll view around the
 * field answers it from the shadow tree on the UI thread
 * (`ReactScrollView.focusSearch` → `ReactScrollViewHelper.findNextFocusableView`). That lookup,
 * `UIManager::findShadowNodeByTag_DEPRECATED`, walked the root of a commit it had just cancelled
 * through a raw pointer: a React commit landing meanwhile on the JS thread freed the tree under
 * it. React Native 0.86 carries the fix behind a flag that is off; 0.87 made it the only path.
 * Every field in the app sits in a scroll view (`Screen`, a sheet's `ScrollArea`, the lists), so
 * no screen-side guard can avoid the walk: the flag is the fix.
 *
 * - `fixFindShadowNodeByTagRaceCondition: true` — the upstream fix: the walk holds the tree's
 *   current revision alive. It covers every caller of the lookup, not only the focus search.
 * - `enableCustomFocusSearchOnClippedElementsAndroid: false` — Android's own focus search again.
 *   The custom one only reaches views `removeClippedSubviews` detached, and nothing here clips, so
 *   it bought nothing and cost two shadow-tree walks per scroll view around a field on every
 *   keyboard connection.
 *
 * A native change: this file and its `app.json` entry are in the fingerprint, so the release that
 * changes them is an APK. It retires itself: once the installed React Native no longer declares
 * the race fix (0.87+ ships it), prebuild warns and writes nothing — delete the plugin then.
 * @see AGENTS.md "Commits & release"
 */
const fs = require('node:fs');
const path = require('node:path');
const { WarningAggregator, withMainApplication } = require('expo/config-plugins');

const TAG = 'react-native-flags';
const BEGIN = `// @metri ${TAG} begin (plugins/${TAG}.js)`;
const END = `// @metri ${TAG} end`;

/** Flag → the value metri runs with. */
const FLAGS = {
  fixFindShadowNodeByTagRaceCondition: true,
  enableCustomFocusSearchOnClippedElementsAndroid: false,
};

/** The flag this plugin exists for; without it the others are not set either. */
const SUBJECT = 'fixFindShadowNodeByTagRaceCondition';

const FLAGS_PACKAGE = 'com.facebook.react.internal.featureflags';
const IMPORTS = [
  'com.facebook.react.common.ReleaseLevel',
  'com.facebook.react.defaults.DefaultNewArchitectureEntryPoint',
  `${FLAGS_PACKAGE}.ReactNativeFeatureFlags`,
  `${FLAGS_PACKAGE}.ReactNativeFeatureFlagsOverrides_RNOSS_Canary_Android`,
  `${FLAGS_PACKAGE}.ReactNativeFeatureFlagsOverrides_RNOSS_Experimental_Android`,
  `${FLAGS_PACKAGE}.ReactNativeFeatureFlagsOverrides_RNOSS_Stable_Android`,
  `${FLAGS_PACKAGE}.ReactNativeFeatureFlagsProvider`,
];

const ANCHOR = /^([ \t]*)loadReactNative\(this\)[ \t]*$/m;

/** The names in `FLAGS` that the installed React Native's provider interface still declares. */
const declaredFlags = (providerSource) =>
  Object.keys(FLAGS).filter((name) => new RegExp(`\\bfun ${name}\\(\\)`).test(providerSource));

/**
 * The flags to set for that provider source: none once it no longer declares `SUBJECT`.
 * @returns {Partial<typeof FLAGS>}
 */
const flagsFor = (providerSource) => {
  const declared = declaredFlags(providerSource);
  return declared.includes(SUBJECT)
    ? Object.fromEntries(declared.map((name) => [name, FLAGS[name]]))
    : {};
};

/**
 * The channel `loadReactNative` picked (as `DefaultNewArchitectureEntryPoint.load` does), with
 * `flags` on top. `dangerouslyForceOverride`, because `override` throws a second time; every
 * other flag keeps the channel's value, and none of these is read before React Native starts.
 */
const overrideBlock = (indent, flags) => {
  const lines = [
    BEGIN,
    'val reactNativeChannelFlags: ReactNativeFeatureFlagsProvider =',
    '  when (DefaultNewArchitectureEntryPoint.releaseLevel) {',
    '    ReleaseLevel.EXPERIMENTAL -> ReactNativeFeatureFlagsOverrides_RNOSS_Experimental_Android()',
    '    ReleaseLevel.CANARY -> ReactNativeFeatureFlagsOverrides_RNOSS_Canary_Android()',
    '    ReleaseLevel.STABLE -> ReactNativeFeatureFlagsOverrides_RNOSS_Stable_Android()',
    '  }',
    'ReactNativeFeatureFlags.dangerouslyForceOverride(',
    '  object : ReactNativeFeatureFlagsProvider by reactNativeChannelFlags {',
    ...Object.entries(flags).map(
      ([name, value]) => `    override fun ${name}(): Boolean = ${value ? 'true' : 'false'}`,
    ),
    '  },',
    ')',
    END,
  ];
  return lines.map((line) => `${indent}${line}`).join('\n');
};

/** `src` without a block an earlier prebuild wrote (so a changed flag replaces it). */
const stripBlock = (src) => {
  const begin = src.indexOf(BEGIN);
  if (begin === -1) return src;
  const end = src.indexOf(END, begin);
  if (end === -1) throw new Error(`[${TAG}] MainApplication.kt holds "${BEGIN}" with no end.`);
  const lineStart = Math.max(0, src.lastIndexOf('\n', begin));
  return src.slice(0, lineStart) + src.slice(end + END.length);
};

/** Adds each missing import after the last one. */
const addImports = (src) => {
  const missing = IMPORTS.filter(
    (name) => !new RegExp(`^import ${name.replace(/\./g, '\\.')}$`, 'm').test(src),
  );
  if (missing.length === 0) return src;
  const imports = [...src.matchAll(/^import .*$/gm)];
  const last = imports[imports.length - 1];
  if (!last) throw new Error(`[${TAG}] MainApplication.kt has no imports to follow.`);
  const at = last.index + last[0].length;
  return `${src.slice(0, at)}\n${missing.map((name) => `import ${name}`).join('\n')}${src.slice(at)}`;
};

/** MainApplication.kt with `flags` set right after `loadReactNative(this)`. */
const applyFlags = (src, flags) => {
  const clean = stripBlock(src);
  if (Object.keys(flags).length === 0) return clean;
  const match = ANCHOR.exec(clean);
  if (!match) {
    throw new Error(
      `[${TAG}] MainApplication.kt has no "loadReactNative(this)" line; the feature flags must be set right after it.`,
    );
  }
  const at = match.index + match[0].length;
  return addImports(`${clean.slice(0, at)}\n${overrideBlock(match[1], flags)}${clean.slice(at)}`);
};

const providerSource = (projectRoot) => {
  const root = path.dirname(require.resolve('react-native/package.json', { paths: [projectRoot] }));
  const file = path.join(
    root,
    'ReactAndroid/src/main/java',
    FLAGS_PACKAGE.replace(/\./g, '/'),
    'ReactNativeFeatureFlagsProvider.kt',
  );
  return fs.readFileSync(file, 'utf8');
};

const withReactNativeFlags = (config) =>
  withMainApplication(config, (mod) => {
    if (mod.modResults.language !== 'kt') {
      throw new Error(
        `[${TAG}] MainApplication is ${mod.modResults.language}; only Kotlin is handled.`,
      );
    }
    const flags = flagsFor(providerSource(mod.modRequest.projectRoot));
    if (Object.keys(flags).length === 0) {
      WarningAggregator.addWarningAndroid(
        TAG,
        `React Native no longer declares ${SUBJECT} (0.87+ ships the fix): remove plugins/${TAG}.js and its app.json entry.`,
      );
    }
    mod.modResults.contents = applyFlags(mod.modResults.contents, flags);
    return mod;
  });

// The plugin is the export Expo calls; the pure parts ride on it for the test.
module.exports = Object.assign(withReactNativeFlags, { FLAGS, flagsFor, applyFlags });
