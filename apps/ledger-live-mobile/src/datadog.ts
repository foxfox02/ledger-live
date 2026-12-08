/**
 * Datadog analytics — DISABLED for the custom build.
 * The @datadog/mobile-react-native pod is incompatible with Xcode 27.2's
 * static-library setup, so it was removed. This module is a no-op that keeps
 * the same exports so the rest of the app compiles unchanged.
 */

export const isDatadogEnabled = false;

export const initializeDatadogProvider = async (): Promise<void> => {
  // no-op
};

export const customErrorEventMapper = () => undefined;
export const customActionEventMapper = () => undefined;
export const customLogEventMapper = () => undefined;

export function broadcastLogger(): void {
  // no-op
}

export const viewNamePredicate = () => undefined;
