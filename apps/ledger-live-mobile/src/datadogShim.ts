/**
 * Datadog shim — no-op replacements for the @datadog/mobile-react-native and
 * @datadog/mobile-react-navigation modules. The native pod was removed because
 * it is incompatible with Xcode 27.2's static-library setup. All Datadog calls
 * become no-ops so the app compiles and runs without analytics.
 */

const noop = () => undefined;

export const DdRum = {
  addAction: noop,
  addError: noop,
  startView: noop,
  stopView: noop,
  addTiming: noop,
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

export type AutoInstrumentationConfiguration = Record<string, unknown>;
