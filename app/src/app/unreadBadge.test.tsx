import { screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SessionState } from "@/lib/auth/sessionStore";
import { jsonResponse } from "@/test/authHarness";
import { renderWithProviders } from "@/test/renderWithProviders";

const sessionState = vi.fn<() => SessionState>();

vi.mock("@/lib/auth/session", async () => ({
  ...(await vi.importActual<typeof import("@/lib/auth/session")>("@/lib/auth/session")),
  useSessionState: () => sessionState(),
}));

const { TabBar } = await import("./TabBar");
const { NotificationsScreen } = await import("./dashboard/notifications/NotificationsScreen");

const fetchMock = vi.spyOn(globalThis, "fetch");

afterEach(() => {
  vi.clearAllMocks();
});

describe("unread notifications in the app", () => {
  it("tabBar_signedInWithUnread_badgesTheHomeTab", async () => {
    sessionState.mockReturnValue({ status: "authenticated", session: { userId: "u-1", email: "ana@peaker.app" } });
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ count: 3 })));

    renderWithProviders(<TabBar />);

    const home = await within(screen.getByRole("navigation")).findByRole("link", { name: /3 unread notifications/ });
    expect(home).toHaveAttribute("href", "/dashboard");
    expect(await within(home).findByText("3")).toBeInTheDocument();
  });

  it("tabBar_anonymous_neverAsksForTheCount", () => {
    sessionState.mockReturnValue({ status: "anonymous", session: undefined });

    renderWithProviders(<TabBar />);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("notificationsScreen_showsTheInbox", async () => {
    sessionState.mockReturnValue({ status: "authenticated", session: { userId: "u-1", email: "ana@peaker.app" } });
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ items: [], nextCursor: null })));

    renderWithProviders(<NotificationsScreen />, { route: "/dashboard/notifications" });

    expect(screen.getByRole("heading", { level: 1, name: "Notifications" })).toBeInTheDocument();
    await vi.waitFor(() => expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/social/notifications"));
  });
});
