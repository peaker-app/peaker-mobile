import { Capacitor, registerPlugin } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";

export type PushPermission = "granted" | "denied" | "prompt";

export interface PushData {
  path?: string;
  notificationId?: string;
}

interface Subscription {
  remove: () => Promise<void>;
}

interface PushEvents {
  registration: { value: string };
  registrationError: { error: string };
  pushNotificationReceived: unknown;
  pushNotificationActionPerformed: { notification: { data?: unknown } };
}

export interface NativePush {
  checkPermissions(): Promise<{ receive: string }>;
  requestPermissions(): Promise<{ receive: string }>;
  register(): Promise<void>;
  unregister(): Promise<void>;
  createChannel(channel: { id: string; name: string }): Promise<void>;
  addListener<E extends keyof PushEvents>(event: E, listener: (payload: PushEvents[E]) => void): Promise<Subscription>;
}

export interface NativeSettings {
  openNotifications(): Promise<void>;
}

export type StopListening = () => void;

export interface PushChannel {
  permission(): Promise<PushPermission>;
  requestPermission(): Promise<PushPermission>;
  obtainToken(): Promise<string>;
  register(channelName: string): Promise<void>;
  unregister(): Promise<void>;
  openSettings(): Promise<void>;
  onToken(listener: (token: string) => void): StopListening;
  onReceived(listener: () => void): StopListening;
  onOpened(listener: (data: PushData) => void): StopListening;
}

export const activityChannelId = "activity";

const permissionOf = ({ receive }: { receive: string }): PushPermission =>
  receive === "granted" || receive === "denied" ? receive : "prompt";

const textOf = (data: unknown, key: string): string | undefined => {
  const value = typeof data === "object" && data !== null ? (data as Record<string, unknown>)[key] : undefined;

  return typeof value === "string" ? value : undefined;
};

const stopAll = (subscriptions: readonly Promise<Subscription>[]): StopListening => () => {
  for (const subscription of subscriptions) {
    void subscription.then((handle) => handle.remove());
  }
};

const obtainToken = async (plugin: NativePush): Promise<string> => {
  const subscriptions: Promise<Subscription>[] = [];
  const outcome = new Promise<string | Error>((resolve) => {
    subscriptions.push(
      plugin.addListener("registration", ({ value }) => resolve(value)),
      plugin.addListener("registrationError", ({ error }) => resolve(new Error(error))),
    );
  });

  try {
    await Promise.all(subscriptions);
    await plugin.register();
    const token = await outcome;

    if (token instanceof Error) {
      throw token;
    }

    return token;
  } finally {
    stopAll(subscriptions)();
  }
};

export const createPushChannel = (plugin: NativePush, settings: NativeSettings): PushChannel => ({
  permission: async () => permissionOf(await plugin.checkPermissions()),
  requestPermission: async () => permissionOf(await plugin.requestPermissions()),
  obtainToken: () => obtainToken(plugin),
  register: async (channelName) => {
    await plugin.createChannel({ id: activityChannelId, name: channelName });
    await plugin.register();
  },
  unregister: () => plugin.unregister(),
  openSettings: () => settings.openNotifications(),
  onToken: (listener) =>
    stopAll([
      plugin.addListener("registration", ({ value }) => listener(value)),
      plugin.addListener("registrationError", () => undefined),
    ]),
  onReceived: (listener) => stopAll([plugin.addListener("pushNotificationReceived", () => listener())]),
  onOpened: (listener) =>
    stopAll([
      plugin.addListener("pushNotificationActionPerformed", ({ notification }) =>
        listener({ path: textOf(notification.data, "path"), notificationId: textOf(notification.data, "notificationId") }),
      ),
    ]),
});

export const isPushAvailable = (): boolean =>
  Capacitor.getPlatform() === "android" && import.meta.env.VITE_PUSH_ENABLED === "true";

export const push: PushChannel = createPushChannel(
  PushNotifications as unknown as NativePush,
  registerPlugin<NativeSettings>("NotificationSettings"),
);
