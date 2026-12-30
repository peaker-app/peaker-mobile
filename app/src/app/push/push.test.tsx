import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionState } from "@/lib/auth/sessionStore";
import type { PushChannel, PushData } from "@/lib/native/push";
import { emptyResponse, jsonResponse, requestOf } from "@/test/authHarness";
import { renderWithProviders } from "@/test/renderWithProviders";

const available = vi.hoisted(() => vi.fn(() => true));
const push = vi.hoisted(() => ({
  permission: vi.fn<PushChannel["permission"]>(),
  requestPermission: vi.fn<PushChannel["requestPermission"]>(),
  obtainToken: vi.fn<PushChannel["obtainToken"]>(),
  register: vi.fn<PushChannel["register"]>(),
  unregister: vi.fn<PushChannel["unregister"]>(),
  openSettings: vi.fn<PushChannel["openSettings"]>(),
  onToken: vi.fn<PushChannel["onToken"]>(),
  onReceived: vi.fn<PushChannel["onReceived"]>(),
  onOpened: vi.fn<PushChannel["onOpened"]>(),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
const sessionState = vi.hoisted(() => vi.fn<() => SessionState>());

vi.mock("sonner", () => ({ toast }));
vi.mock("@/lib/native/push", () => ({ isPushAvailable: available, push }));
vi.mock("@/lib/auth/session", () => ({ useSessionState: () => sessionState() }));
vi.mock("@/lib/auth/sessionStore", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/sessionStore")>()),
  getSessionState: () => sessionState(),
}));

const { PushPermissionCard } = await import("./PushPermissionCard");
const { PushSwitch } = await import("./PushSwitch");
const { routeOfPush, usePushNotifications } = await import("./usePushNotifications");
const { releasePushDevice } = await import("@/lib/push/devices");
const { silencePush } = await import("@/lib/push/silence");
const { usePushPreference } = await import("@/stores/pushPreference");

const signedIn: SessionState = { status: "authenticated", session: { userId: "u-1", email: "ana@peaker.app" } };
const fetchMock = vi.spyOn(globalThis, "fetch");
const deviceUrl = "http://localhost:8080/api/social/me/push-devices/device-1";

const requests = () =>
  fetchMock.mock.calls.map((call) => {
    const { url, init } = requestOf(call as unknown[]);

    return { url, method: init.method ?? "GET", body: init.body };
  });

const registration = {
  url: deviceUrl,
  method: "PUT",
  body: JSON.stringify({ token: "token-1", platform: "Android", locale: "en" }),
};

const Screen = () => {
  usePushNotifications();

  return <p>{useLocation().pathname}</p>;
};

beforeEach(() => {
  available.mockReturnValue(true);
  sessionState.mockReturnValue(signedIn);
  push.permission.mockResolvedValue("prompt");
  push.requestPermission.mockResolvedValue("granted");
  push.obtainToken.mockResolvedValue("token-1");
  push.register.mockResolvedValue();
  push.unregister.mockResolvedValue();
  push.openSettings.mockResolvedValue();
  push.onToken.mockReturnValue(vi.fn());
  push.onReceived.mockReturnValue(vi.fn());
  push.onOpened.mockReturnValue(vi.fn());
  usePushPreference.setState({ installationId: "device-1", ownerId: undefined, enabled: false });
  fetchMock.mockImplementation(() => Promise.resolve(emptyResponse(204)));
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("PushPermissionCard", () => {
  it("card_activate_asksForPermissionRegistersTheDeviceAndLeaves", async () => {
    renderWithProviders(<PushPermissionCard />);
    const button = await screen.findByRole("button", { name: "Turn on" });
    expect(push.requestPermission).not.toHaveBeenCalled();
    push.permission.mockResolvedValue("granted");

    await userEvent.click(button);

    await vi.waitFor(() => expect(button).not.toBeInTheDocument());
    expect(requests()).toEqual([registration]);
    expect(usePushPreference.getState()).toMatchObject({ ownerId: "u-1", enabled: true });
    expect(toast.success).toHaveBeenCalledWith("Notifications are on for this phone.");
  });

  it("card_permissionRefusedForGood_leadsToTheSystemSettings", async () => {
    push.requestPermission.mockResolvedValue("denied");
    renderWithProviders(<PushPermissionCard />);

    await userEvent.click(await screen.findByRole("button", { name: "Turn on" }));
    await userEvent.click(await screen.findByRole("button", { name: "Open settings" }));

    expect(push.openSettings).toHaveBeenCalledOnce();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(usePushPreference.getState().enabled).toBe(false);
  });

  it("card_registrationFails_saysSoAndStays", async () => {
    push.obtainToken.mockRejectedValue(new Error("SERVICE_NOT_AVAILABLE"));
    renderWithProviders(<PushPermissionCard />);

    await userEvent.click(await screen.findByRole("button", { name: "Turn on" }));

    await vi.waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
    expect(usePushPreference.getState().enabled).toBe(false);
  });

  it("card_turnedOffInAccount_doesNotInsist", async () => {
    usePushPreference.setState({ ownerId: "u-1", enabled: false });
    const { container } = renderWithProviders(<PushPermissionCard />);

    await vi.waitFor(() => expect(push.permission).toHaveBeenCalled());

    expect(container).toBeEmptyDOMElement();
  });

  it("card_withoutPushSupport_isAbsent", () => {
    available.mockReturnValue(false);
    const { container } = renderWithProviders(<PushPermissionCard />);

    expect(container).toBeEmptyDOMElement();
    expect(push.permission).not.toHaveBeenCalled();
  });
});

describe("PushSwitch", () => {
  it("switch_turnedOff_removesTheDeviceAndItsToken", async () => {
    push.permission.mockResolvedValue("granted");
    usePushPreference.setState({ ownerId: "u-1", enabled: true });
    renderWithProviders(<PushSwitch />);
    const toggle = await screen.findByRole("switch", { name: "Phone notifications" });
    expect(toggle).toBeChecked();

    await userEvent.click(toggle);

    await vi.waitFor(() => expect(toggle).not.toBeChecked());
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith("This phone will no longer receive notifications."));
    expect(requests()).toEqual([{ url: deviceUrl, method: "DELETE", body: undefined }]);
    expect(push.unregister).toHaveBeenCalledOnce();
  });

  it("switch_removalFails_staysOn", async () => {
    push.permission.mockResolvedValue("granted");
    usePushPreference.setState({ ownerId: "u-1", enabled: true });
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({}, 503)));
    renderWithProviders(<PushSwitch />);
    const toggle = await screen.findByRole("switch");

    await userEvent.click(toggle);

    await vi.waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
    expect(toggle).toBeChecked();
    expect(push.unregister).not.toHaveBeenCalled();
  });

  it("switch_turnedOn_registersTheDevice", async () => {
    push.permission.mockResolvedValue("granted");
    renderWithProviders(<PushSwitch />);

    await userEvent.click(await screen.findByRole("switch"));

    await vi.waitFor(() => expect(screen.getByRole("switch")).toBeChecked());
    await vi.waitFor(() => expect(requests()).toEqual([registration]));
  });

  it("switch_blockedInTheSystem_isDisabledAndOffersTheSettings", async () => {
    push.permission.mockResolvedValue("denied");
    renderWithProviders(<PushSwitch />);

    expect(await screen.findByRole("switch")).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Open settings" }));

    expect(push.openSettings).toHaveBeenCalledOnce();
  });

  it("switch_choiceOfAnotherAccount_doesNotCarryOver", async () => {
    push.permission.mockResolvedValue("granted");
    usePushPreference.setState({ ownerId: "someone-else", enabled: true });
    renderWithProviders(<PushSwitch />);

    expect(await screen.findByRole("switch")).not.toBeChecked();
  });
});

describe("usePushNotifications", () => {
  it("start_enabledForThisUser_registersAndSendsEveryToken", async () => {
    usePushPreference.setState({ ownerId: "u-1", enabled: true });
    renderWithProviders(<Screen />);

    push.onToken.mock.calls[0]?.[0]("token-1");

    expect(push.register).toHaveBeenCalledExactlyOnceWith("Activity");
    await vi.waitFor(() => expect(requests()).toEqual([registration]));
  });

  it("start_neverEnabled_doesNotTouchFirebase", () => {
    renderWithProviders(<Screen />);

    expect(push.register).not.toHaveBeenCalled();
  });

  it("start_withoutPushSupport_listensToNothing", () => {
    available.mockReturnValue(false);
    renderWithProviders(<Screen />);

    expect(push.onReceived).not.toHaveBeenCalled();
    expect(push.onOpened).not.toHaveBeenCalled();
  });

  it("tap_opensThePathAndMarksTheNoticeRead", async () => {
    renderWithProviders(<Screen />);
    const open = push.onOpened.mock.calls[0]?.[0] as (data: PushData) => void;

    act(() => open({ path: "/ascents/a-1", notificationId: "n-1" }));

    expect(screen.getByText("/ascents/a-1")).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(requests()[0]).toMatchObject({ url: expect.stringContaining("n-1"), method: "POST" }),
    );
  });

  it("foregroundPush_doesNotNavigate", () => {
    renderWithProviders(<Screen />);

    act(() => push.onReceived.mock.calls[0]?.[0]());

    expect(screen.getByText("/")).toBeInTheDocument();
  });

  it.each([
    ["/ascents/a-1", "/ascents/a-1"],
    ["//evil.example", "/dashboard/notifications"],
    ["https://evil.example", "/dashboard/notifications"],
    [undefined, "/dashboard/notifications"],
  ])("routeOfPush_%s_opens%s", (path, expected) => {
    expect(routeOfPush(path)).toBe(expected);
  });
});

describe("leaving the session", () => {
  it("releasePushDevice_enabled_removesTheDeviceEvenIfItFails", async () => {
    usePushPreference.setState({ ownerId: "u-1", enabled: true });
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(releasePushDevice()).resolves.toBeUndefined();

    expect(requests()[0]).toMatchObject({ url: deviceUrl, method: "DELETE" });
  });

  it("releasePushDevice_neverEnabled_callsNothing", async () => {
    await releasePushDevice();

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("silencePush_enabled_dropsTheTokenWithoutThrowing", async () => {
    usePushPreference.setState({ ownerId: "u-1", enabled: true });
    push.unregister.mockRejectedValue(new Error("offline"));

    await expect(silencePush()).resolves.toBeUndefined();

    expect(push.unregister).toHaveBeenCalledOnce();
  });

  it("silencePush_neverEnabled_leavesFirebaseAlone", async () => {
    await silencePush();

    expect(push.unregister).not.toHaveBeenCalled();
  });
});
