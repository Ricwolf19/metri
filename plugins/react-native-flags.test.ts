import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import plugin from './react-native-flags.js';

const { FLAGS, applyFlags, flagsFor } = plugin;

// What `expo prebuild` writes for SDK 57 (android/app/src/main/java/…/MainApplication.kt).
const MAIN_APPLICATION = `package com.ricwolf19.metri

import android.app.Application
import android.content.res.Configuration

import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.ReactPackage
import com.facebook.react.ReactHost
import com.facebook.react.common.ReleaseLevel
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint

import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ExpoReactHostFactory

class MainApplication : Application(), ReactApplication {

  override fun onCreate() {
    super.onCreate()
    DefaultNewArchitectureEntryPoint.releaseLevel = try {
      ReleaseLevel.valueOf(BuildConfig.REACT_NATIVE_RELEASE_LEVEL.uppercase())
    } catch (e: IllegalArgumentException) {
      ReleaseLevel.STABLE
    }
    loadReactNative(this)
    ApplicationLifecycleDispatcher.onApplicationCreate(this)
  }
}
`;

const installedProvider = () => {
  const require = createRequire(import.meta.url);
  const root = dirname(require.resolve('react-native/package.json'));
  return readFileSync(
    join(
      root,
      'ReactAndroid/src/main/java/com/facebook/react/internal/featureflags/ReactNativeFeatureFlagsProvider.kt',
    ),
    'utf8',
  );
};

const lineOf = (src: string, text: string) => src.split('\n').findIndex((l) => l.includes(text));

describe('react-native-flags plugin', () => {
  // Sentry METRI-MOBILE-B (1.28.0): without it, a text field connecting to the keyboard could
  // walk a freed shadow tree. The plugin only runs while app.json names it.
  it('is registered in app.json', () => {
    const appJson = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
    expect(appJson.expo.plugins).toContain('./plugins/react-native-flags');
  });

  // The crash fix only exists while this holds: React Native 0.86 declares the flag and leaves it
  // off. When an upgrade fails this, React Native ships the fix itself (0.87+): delete the plugin.
  it('sets every flag on the installed React Native, the race fix among them', () => {
    expect(flagsFor(installedProvider())).toEqual({
      fixFindShadowNodeByTagRaceCondition: true,
      enableCustomFocusSearchOnClippedElementsAndroid: false,
    });
  });

  it('sets nothing once React Native no longer declares the race fix', () => {
    const later =
      'public interface ReactNativeFeatureFlagsProvider {\n' +
      '  @DoNotStrip public fun enableCustomFocusSearchOnClippedElementsAndroid(): Boolean\n}';
    expect(flagsFor(later)).toEqual({});
    expect(applyFlags(MAIN_APPLICATION, {})).toBe(MAIN_APPLICATION);
  });

  it('overrides the flags right after React Native loads its own, before anything starts', () => {
    const out = applyFlags(MAIN_APPLICATION, FLAGS);
    const load = lineOf(out, 'loadReactNative(this)');
    const override = lineOf(out, 'ReactNativeFeatureFlags.dangerouslyForceOverride(');
    expect(override).toBeGreaterThan(load);
    expect(override).toBeLessThan(
      lineOf(out, 'ApplicationLifecycleDispatcher.onApplicationCreate'),
    );
    expect(out).toContain('override fun fixFindShadowNodeByTagRaceCondition(): Boolean = true');
    expect(out).toContain(
      'override fun enableCustomFocusSearchOnClippedElementsAndroid(): Boolean = false',
    );
    // Every other flag keeps the release channel's value.
    expect(out).toContain('object : ReactNativeFeatureFlagsProvider by reactNativeChannelFlags {');
    expect(out).toContain(
      'ReleaseLevel.STABLE -> ReactNativeFeatureFlagsOverrides_RNOSS_Stable_Android()',
    );
    // At the anchor's indentation.
    expect(out).toMatch(/^ {4}ReactNativeFeatureFlags\.dangerouslyForceOverride\($/m);
  });

  it('adds each import once, keeping the ones the template has', () => {
    const out = applyFlags(MAIN_APPLICATION, FLAGS);
    for (const name of [
      'com.facebook.react.common.ReleaseLevel',
      'com.facebook.react.defaults.DefaultNewArchitectureEntryPoint',
      'com.facebook.react.internal.featureflags.ReactNativeFeatureFlags',
      'com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsProvider',
      'com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsOverrides_RNOSS_Stable_Android',
    ]) {
      expect(out.match(new RegExp(`^import ${name.replace(/\./g, '\\.')}$`, 'gm'))).toHaveLength(1);
    }
    expect(lineOf(out, 'import com.facebook.react.internal')).toBeLessThan(
      lineOf(out, 'class MainApplication'),
    );
  });

  it('is idempotent, and a later prebuild replaces the block it wrote', () => {
    const once = applyFlags(MAIN_APPLICATION, FLAGS);
    expect(applyFlags(once, FLAGS)).toBe(once);
    const changed = applyFlags(once, { fixFindShadowNodeByTagRaceCondition: true });
    expect(changed.match(/dangerouslyForceOverride/g)).toHaveLength(1);
    expect(changed).not.toContain('enableCustomFocusSearchOnClippedElementsAndroid');
  });

  it('fails the prebuild when the template no longer loads React Native the same way', () => {
    const moved = MAIN_APPLICATION.replace('loadReactNative(this)', 'SoLoader.init(this, false)');
    expect(() => applyFlags(moved, FLAGS)).toThrow(/loadReactNative\(this\)/);
  });
});
