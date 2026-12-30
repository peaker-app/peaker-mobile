import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionState } from "@/lib/auth/sessionStore";
import { jsonResponse } from "@/test/authHarness";
import { renderWithProviders } from "@/test/renderWithProviders";
import type {
  FollowListItemResponse,
  PagedResponse,
  ProfileCardResponse,
  PublicProfileResponse,
  RelationshipSummaryResponse,
} from "@/types/api";

const sessionState = vi.fn<() => SessionState>();

vi.mock("@/lib/auth/session", async () => ({
  ...(await vi.importActual<typeof import("@/lib/auth/session")>("@/lib/auth/session")),
  useSessionState: () => sessionState(),
}));

const { ClimbersScreen } = await import("./ClimbersScreen");
const { FollowListScreen } = await import("./FollowListScreen");
const { PublicProfileScreen } = await import("./PublicProfileScreen");
const { RequestsScreen } = await import("@/app/dashboard/requests/RequestsScreen");
const { BlockedScreen } = await import("@/app/dashboard/settings/BlockedScreen");

const anonymous: SessionState = { status: "anonymous", session: undefined };
const signedInAs = (userId: string): SessionState => ({
  status: "authenticated",
  session: { userId, email: `${userId}@peaker.app` },
});

const profile = (overrides: Partial<PublicProfileResponse> = {}): PublicProfileResponse => ({
  userId: "u-1",
  displayName: "Ana",
  slug: "ana",
  bio: null,
  avatarUrl: null,
  countryCode: "ES",
  visibility: "Public",
  stats: {
    totalAscents: 2,
    distinctPeaks: 1,
    highestAltitudeMeters: 3404,
    highestPeakId: "peak-1",
    highestPeakName: "Aneto",
    lastAscentDate: "2026-07-20",
  },
  ...overrides,
});

const summary = (relationship: RelationshipSummaryResponse["relationship"]): RelationshipSummaryResponse => ({
  userId: "u-1",
  followersCount: 3,
  followingCount: 2,
  relationship,
});

const paged = <T,>(items: T[]): PagedResponse<T> => ({
  items,
  page: 1,
  size: 20,
  totalCount: items.length,
  totalPages: items.length === 0 ? 0 : 1,
});

const card = (userId: string, displayName: string): ProfileCardResponse => ({
  userId,
  displayName,
  slug: userId,
  avatarUrl: null,
  visibility: "Public",
});

const fetchMock = vi.spyOn(globalThis, "fetch");

const serve = (routes: [string, () => Response][]) =>
  fetchMock.mockImplementation((input) => {
    const url = String(input);
    const match = [...routes, ["/badges", () => jsonResponse([])] as [string, () => Response]].find(([fragment]) =>
      url.includes(fragment),
    );

    return Promise.resolve(match ? match[1]() : jsonResponse(paged([])));
  });

const renderAt = (route: string) =>
  renderWithProviders(
    <Routes>
      <Route path="/climbers" element={<ClimbersScreen />} />
      <Route path="/climbers/:slug" element={<PublicProfileScreen />} />
      <Route path="/climbers/:slug/followers" element={<FollowListScreen tab="followers" />} />
      <Route path="/climbers/:slug/following" element={<FollowListScreen tab="following" />} />
      <Route path="/dashboard/requests" element={<RequestsScreen />} />
      <Route path="/dashboard/settings/blocked" element={<BlockedScreen />} />
    </Routes>,
    { route },
  );

const followers: FollowListItemResponse[] = [{ userId: "u-2", sinceUtc: "2026-12-01T10:00:00Z" }];

beforeEach(() => {
  sessionState.mockReturnValue(anonymous);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("social screens", () => {
  it("climbersScreen_readsTheSearchFromTheUrl", async () => {
    serve([]);

    renderAt("/climbers?q=ana");

    expect(screen.getByRole("heading", { level: 1, name: "Climbers" })).toBeInTheDocument();
    expect(await screen.findByDisplayValue("ana")).toBeInTheDocument();
  });

  it("publicProfile_anonymous_offersToSignInToFollowAndShowsTheCounts", async () => {
    serve([
      ["/profiles/by-slug/ana", () => jsonResponse(profile())],
      ["/summary", () => jsonResponse(summary(null))],
    ]);

    renderAt("/climbers/ana");

    expect(await screen.findByRole("link", { name: "Follow" })).toHaveAttribute("href", "/login?next=%2Fclimbers%2Fana");
    expect(await screen.findByRole("link", { name: "3 followers" })).toHaveAttribute("href", "/climbers/ana/followers");
    expect(screen.getByRole("tab", { name: "Ascents" })).toBeInTheDocument();
  });

  it("publicProfile_signedIn_offersToFollowAndSaysTheyFollowYou", async () => {
    sessionState.mockReturnValue(signedInAs("u-9"));
    serve([
      ["/profiles/by-slug/ana", () => jsonResponse(profile())],
      ["/summary", () => jsonResponse(summary("FollowsYou"))],
    ]);

    renderAt("/climbers/ana");

    expect(await screen.findByRole("button", { name: "Follow" })).toBeInTheDocument();
    expect(screen.getByText("Follows you")).toBeInTheDocument();
  });

  it("publicProfile_blockedByTheViewer_showsOnlyTheBlockedNotice", async () => {
    sessionState.mockReturnValue(signedInAs("u-9"));
    serve([["/profiles/by-slug/ana", () => jsonResponse(profile({ blockedByViewer: true, stats: null }))]]);

    renderAt("/climbers/ana");

    expect(await screen.findByRole("button", { name: /unblock/i })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Ascents" })).not.toBeInTheDocument();
  });

  it("publicProfile_hiddenByModeration_warnsAboutIt", async () => {
    serve([["/profiles/by-slug/ana", () => jsonResponse(profile({ moderationStatus: "Hidden" }))]]);

    renderAt("/climbers/ana");

    expect(await screen.findByRole("heading", { level: 1, name: "Ana" })).toBeInTheDocument();
    expect(screen.getAllByRole("status").length + screen.queryAllByRole("alert").length).toBeGreaterThan(0);
  });

  it("followList_owner_canRemoveAFollowerAndGoBack", async () => {
    sessionState.mockReturnValue(signedInAs("u-1"));
    serve([
      ["/profiles/by-slug/ana", () => jsonResponse(profile())],
      ["/users/u-1/followers", () => jsonResponse(paged(followers))],
      ["/profiles/cards", () => jsonResponse([card("u-2", "Bea")])],
    ]);

    renderAt("/climbers/ana/followers");

    expect(await screen.findByRole("link", { name: "Bea" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /remove/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Ana's profile" })).toHaveAttribute("href", "/climbers/ana");
    expect(screen.getByRole("link", { name: "Followers" })).toHaveAttribute("aria-current", "page");
  });

  it("followList_visitor_seesTheListWithoutActions", async () => {
    sessionState.mockReturnValue(signedInAs("u-9"));
    serve([
      ["/profiles/by-slug/ana", () => jsonResponse(profile())],
      ["/users/u-1/following", () => jsonResponse(paged(followers))],
      ["/profiles/cards", () => jsonResponse([card("u-2", "Bea")])],
    ]);

    renderAt("/climbers/ana/following");

    expect(await screen.findByRole("link", { name: "Bea" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /unfollow|remove/i })).not.toBeInTheDocument();
  });

  it("followList_empty_saysSo", async () => {
    serve([["/profiles/by-slug/ana", () => jsonResponse(profile())]]);

    renderAt("/climbers/ana/followers");

    expect(await screen.findByText("No followers yet.")).toBeInTheDocument();
  });

  it("followList_closedProfile_saysTheListIsEmptyInsteadOfFailing", async () => {
    serve([
      ["/profiles/by-slug/ana", () => jsonResponse(profile({ stats: null, visibility: "Private" }))],
      ["/users/u-1/followers", () => jsonResponse({ status: 404, title: "Profile.NotFound" }, 404)],
    ]);

    renderAt("/climbers/ana/followers");

    expect(await screen.findByText("No followers yet.")).toBeInTheDocument();
  });

  it("followList_unknownClimber_isNotFound", async () => {
    serve([["/profiles/by-slug/nadie", () => jsonResponse({ status: 404, title: "Profile.NotFound" }, 404)]]);

    renderAt("/climbers/nadie/followers");

    expect(await screen.findByRole("heading", { level: 1 })).not.toHaveTextContent("Followers");
  });

  it("requestsScreen_readsTheTabFromTheUrl", async () => {
    sessionState.mockReturnValue(signedInAs("u-1"));
    serve([]);

    renderAt("/dashboard/requests?tab=sent");

    expect(screen.getByRole("heading", { level: 1, name: "Follow requests" })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Sent" })).toHaveAttribute("aria-current", "page");
  });

  it("blockedScreen_listsWhoYouBlocked", async () => {
    sessionState.mockReturnValue(signedInAs("u-1"));
    serve([
      ["/social/blocks", () => jsonResponse(paged([{ userId: "u-2", blockedAtUtc: "2026-12-01T10:00:00Z" }]))],
      ["/profiles/cards", () => jsonResponse([card("u-2", "Bea")])],
    ]);

    renderAt("/dashboard/settings/blocked");

    expect(screen.getByRole("heading", { level: 1, name: "Blocked" })).toBeInTheDocument();
    expect(await screen.findByText("Bea")).toBeInTheDocument();
  });
});
