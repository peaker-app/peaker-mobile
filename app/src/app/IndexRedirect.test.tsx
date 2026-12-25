import { screen } from "@testing-library/react";
import { Route, Routes, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SessionState } from "@/lib/auth/sessionStore";
import { renderWithProviders } from "@/test/renderWithProviders";

const sessionState = vi.fn<() => SessionState>();

vi.mock("@/lib/auth/session", () => ({
  useSessionState: () => sessionState(),
}));

const { IndexRedirect } = await import("./IndexRedirect");

const DestinationProbe = () => {
  const { pathname, search } = useLocation();

  return <p data-testid="destination">{`${pathname}${search}`}</p>;
};

const renderIndex = (route: string) =>
  renderWithProviders(
    <Routes>
      <Route index element={<IndexRedirect />} />
      <Route path="/peaks" element={<DestinationProbe />} />
      <Route path="/dashboard" element={<DestinationProbe />} />
    </Routes>,
    { route },
  );

afterEach(() => {
  vi.clearAllMocks();
});

describe("IndexRedirect", () => {
  it("indexRedirect_signedIn_landsOnTheHomeTab", () => {
    sessionState.mockReturnValue({ status: "authenticated", session: { userId: "u-1", email: "ana@peaker.app" } });

    renderIndex("/");

    expect(screen.getByTestId("destination")).toHaveTextContent("/dashboard");
  });

  it("indexRedirect_anonymous_landsOnThePeaksKeepingTheQuery", () => {
    sessionState.mockReturnValue({ status: "anonymous", session: undefined });

    renderIndex("/?q=aneto");

    expect(screen.getByTestId("destination")).toHaveTextContent("/peaks?q=aneto");
  });
});
