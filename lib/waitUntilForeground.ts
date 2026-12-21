import { AppState } from "react-native";

/**
 * Resolves once the app is no longer in the background.
 *
 * The daily update task (see app/_layout.tsx) launches the whole app in the
 * background, and the OS suspends or kills it again within moments. Anything
 * that must run to completion, or needs the user, should wait for this first.
 */
export function waitUntilForeground(): Promise<void> {
  if (AppState.currentState !== "background") return Promise.resolve();

  return new Promise((resolve) => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") return;
      subscription.remove();
      resolve();
    });
  });
}
