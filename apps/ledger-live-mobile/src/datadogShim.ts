/**
 * Datadog shim — no-op replacements for the @datadog/mobile-react-native and
 * @datadog/mobile-react-navigation modules. The native pod was removed because
 * it is incompatible with Xcode 27.2's static-library setup. All Datadog calls
 * become no-ops so the app compiles and runs without analytics.
 */

import React from "react";

const noop = () => undefined;

export const DdRum = {
  addAction: noop,
  addError: noop,
  startView: noop,
  stopView: noop,
  addTiming: noop,
  addViewLoadingTime: noop,
  setGlobalAttributes: noop,
  removeGlobalAttributes: noop,
};

export const DdLogs = {
  debug: noop,
  info: noop,
  warn: noop,
  error: noop,
};

export const ErrorSource = {
  CUSTOM: "custom",
  NETWORK: "network",
  SOURCE: "source",
  CONSOLE: "console",
  LOGGER: "logger",
  WEBVIEW: "webview",
};

export const RumActionType = {
  TAP: "tap",
  SCROLL: "scroll",
  SWIPE: "swipe",
  CLICK: "click",
  CUSTOM: "custom",
};

export const DdRumReactNavigationTracking = {
  startTrackingViews: noop,
};

/** React component shim — renders children with no analytics wiring. */
export const DatadogProvider = ({ children }: { children: React.ReactNode }) => children;

/** Native SDK shim — all methods no-op. */
export const DdSdkReactNative = {
  setUserInfo: noop,
  setTrackingConsent: noop,
  setAttributes: noop,
  getCrashesCount: async () => 0,
  getAttributes: async () => ({}),
};

/** Tracking consent shim. */
export const TrackingConsent = {
  GRANTED: "granted",
  NOT_GRANTED: "not_granted",
  PENDING: "pending",
};

/** Propagator types (string values mirror the Datadog enum). */
export const PropagatorType = {
  DATADOG: "datadog",
  B3: "b3",
  B3MULTI: "b3multi",
  TRACECONTEXT: "tracecontext",
};

export type AutoInstrumentationConfiguration = Record<string, unknown>;
