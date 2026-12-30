import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { focusManager } from "@tanstack/react-query";

export interface AppStateSource {
  addListener: (
    event: "appStateChange",
    listener: (state: { isActive: boolean }) => void,
  ) => Promise<{ remove: () => Promise<void> }>;
}

export const followAppState = (source: AppStateSource) => (handleFocus: (focused?: boolean) => void) => {
  const subscription = source.addListener("appStateChange", ({ isActive }) => handleFocus(isActive));

  return () => {
    void subscription.then((handle) => handle.remove());
  };
};

export const connectAppFocus = (source: AppStateSource = App, isNative = Capacitor.isNativePlatform()): void => {
  if (isNative) {
    focusManager.setEventListener(followAppState(source));
  }
};
