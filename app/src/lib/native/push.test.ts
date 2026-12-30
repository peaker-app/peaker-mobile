import { afterEach, describe, expect, it, vi } from "vitest";
import { createPushChannel, isPushAvailable, type NativePush } from "./push";

const getPlatform = vi.hoisted(() => vi.fn(() => "android"));

vi.mock("@capacitor/core", async (importOriginal) => {
  const original = await importOriginal<typeof import("@capacitor/core")>();

  return { ...original, Capacitor: { ...original.Capacitor, getPlatform } };
});

type Listener = (payload: unknown) => void;

const fakePlugin = () => {
  const listeners = new Map<string, Set<Listener>>();
  const emit = (event: string, payload: unknown) => {
    for (const listener of listeners.get(event) ?? []) {
      listener(payload);
    }
  };
  const plugin = {
    checkPermissions: vi.fn(() => Promise.resolve({ receive: "prompt-with-rationale" })),
    requestPermissions: vi.fn(() => Promise.resolve({ receive: "granted" })),
    register: vi.fn(() => Promise.resolve()),
    unregister: vi.fn(() => Promise.resolve()),
    createChannel: vi.fn(() => Promise.resolve()),
    addListener: (event: string, listener: Listener) => {
      const current = listeners.get(event) ?? new Set<Listener>();
      listeners.set(event, current.add(listener));

      return Promise.resolve({
        remove: () => {
          current.delete(listener);

          return Promise.resolve();
        },
      });
    },
  };

  return { plugin, emit, count: (event: string) => listeners.get(event)?.size ?? 0 };
};

const channelOf = (plugin: ReturnType<typeof fakePlugin>["plugin"], openNotifications = vi.fn(() => Promise.resolve())) =>
  createPushChannel(plugin as unknown as NativePush, { openNotifications });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isPushAvailable", () => {
  it.each([
    ["android", "true", true],
    ["android", "false", false],
    ["ios", "true", false],
    ["web", "true", false],
  ])("isPushAvailable_on%sWithFirebase%s_is%s", (platform, enabled, expected) => {
    getPlatform.mockReturnValue(platform);
    vi.stubEnv("VITE_PUSH_ENABLED", enabled);

    expect(isPushAvailable()).toBe(expected);
  });
});

describe("createPushChannel", () => {
  it("permission_neverAnsweredOrAskedOnce_isPrompt", async () => {
    await expect(channelOf(fakePlugin().plugin).permission()).resolves.toBe("prompt");
  });

  it("requestPermission_reportsTheAnswer", async () => {
    const { plugin } = fakePlugin();
    plugin.requestPermissions.mockResolvedValue({ receive: "denied" });

    await expect(channelOf(plugin).requestPermission()).resolves.toBe("denied");
  });

  it("obtainToken_registered_resolvesAndStopsListening", async () => {
    const { plugin, emit, count } = fakePlugin();
    plugin.register.mockImplementation(() => {
      emit("registration", { value: "token-1" });

      return Promise.resolve();
    });

    await expect(channelOf(plugin).obtainToken()).resolves.toBe("token-1");
    await vi.waitFor(() => expect(count("registration") + count("registrationError")).toBe(0));
  });

  it("obtainToken_firebaseFails_rejects", async () => {
    const { plugin, emit } = fakePlugin();
    plugin.register.mockImplementation(() => {
      emit("registrationError", { error: "SERVICE_NOT_AVAILABLE" });

      return Promise.resolve();
    });

    await expect(channelOf(plugin).obtainToken()).rejects.toThrow("SERVICE_NOT_AVAILABLE");
  });

  it("register_createsTheChannelTheManifestNames", async () => {
    const { plugin } = fakePlugin();

    await channelOf(plugin).register("Actividad");

    expect(plugin.createChannel).toHaveBeenCalledWith({ id: "activity", name: "Actividad" });
    expect(plugin.register).toHaveBeenCalledOnce();
  });

  it("unregisterAndOpenSettings_delegateToTheDevice", async () => {
    const { plugin } = fakePlugin();
    const openNotifications = vi.fn(() => Promise.resolve());
    const channel = channelOf(plugin, openNotifications);

    await channel.unregister();
    await channel.openSettings();

    expect(plugin.unregister).toHaveBeenCalledOnce();
    expect(openNotifications).toHaveBeenCalledOnce();
  });

  it("onToken_rotation_isReportedUntilStopped", async () => {
    const { plugin, emit, count } = fakePlugin();
    const listener = vi.fn();
    const stop = channelOf(plugin).onToken(listener);

    emit("registration", { value: "token-2" });
    emit("registrationError", { error: "ignored" });
    stop();
    await vi.waitFor(() => expect(count("registration")).toBe(0));

    expect(listener).toHaveBeenCalledExactlyOnceWith("token-2");
  });

  it("onReceived_foregroundMessage_isAnnounced", () => {
    const { plugin, emit } = fakePlugin();
    const listener = vi.fn();
    channelOf(plugin).onReceived(listener);

    emit("pushNotificationReceived", {});

    expect(listener).toHaveBeenCalledOnce();
  });

  it("onOpened_keepsOnlyTheTextFieldsItKnows", () => {
    const { plugin, emit } = fakePlugin();
    const listener = vi.fn();
    channelOf(plugin).onOpened(listener);

    emit("pushNotificationActionPerformed", { notification: { data: { path: "/ascents/a-1", notificationId: 7 } } });
    emit("pushNotificationActionPerformed", { notification: {} });

    expect(listener).toHaveBeenNthCalledWith(1, { path: "/ascents/a-1", notificationId: undefined });
    expect(listener).toHaveBeenNthCalledWith(2, { path: undefined, notificationId: undefined });
  });
});
