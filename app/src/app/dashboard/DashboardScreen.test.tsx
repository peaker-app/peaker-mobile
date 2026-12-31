import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { jsonResponse, jwt } from "@/test/authHarness";
import { renderWithProviders } from "@/test/renderWithProviders";
import type {
  AscentSummaryResponse,
  PagedResponse,
  ProfileResponse,
  ProfileStatsResponse,
} from "@/types/api";

vi.mock("@capacitor/preferences", () => ({
  Preferences: {
    get: () => Promise.resolve({ value: null }),
    set: () => Promise.resolve(),
  },
}));

const { DashboardScreen } = await import("./DashboardScreen");
const { markAnonymous, markAuthenticated } = await import("@/lib/auth/sessionStore");
const { useEmailConfirmation } = await import("@/stores/emailConfirmation");

const profile: ProfileResponse = {
  id: "p-1",
  userId: "u-1",
  displayName: "Ana",
  slug: "ana",
  bio: null,
  avatarUrl: null,
  countryCode: "ES",
  visibility: "Public",
};

const stats: ProfileStatsResponse = {
  totalAscents: 12,
  distinctPeaks: 9,
  highestAltitudeMeters: 3404,
  highestPeakId: "peak-1",
  highestPeakName: "Aneto",
  lastAscentDate: "2026-07-20",
};

const ascent: AscentSummaryResponse = {
  id: "a-1",
  peakId: "peak-1",
  peakName: "Aneto",
  peakAltitudeMeters: 3404,
  ascentDate: "2026-07-20",
  visibility: "Public",
  thumbnailUrl: null,
  companionIds: [],
};

const recent = (
  items: AscentSummaryResponse[],
): PagedResponse<AscentSummaryResponse> => ({
  items,
  page: 1,
  size: 5,
  totalCount: items.length,
  totalPages: 1,
});

const fetchMock = vi.spyOn(globalThis, "fetch");

const routeTo = (
  responses: Partial<{ profile: Response; stats: Response; ascents: Response; peaks: Response; feed: Response }>,
) => {
  fetchMock.mockImplementation((input) => {
    const url = String(input);

    if (url.includes("/notifications/unread-count")) {
      return Promise.resolve(jsonResponse({ count: 0 }));
    }

    if (url.includes("/social/feed")) {
      return Promise.resolve(responses.feed ?? jsonResponse({ items: [], nextCursor: null }));
    }

    if (url.includes("/peaks?")) {
      return Promise.resolve(responses.peaks ?? jsonResponse(recent([])));
    }

    if (url.includes("/profiles/me/stats")) {
      return Promise.resolve(responses.stats ?? jsonResponse(stats));
    }

    if (url.includes("/profiles/me")) {
      return Promise.resolve(responses.profile ?? jsonResponse(profile));
    }

    return Promise.resolve(responses.ascents ?? jsonResponse(recent([ascent])));
  });
};

beforeEach(() => {
  useEmailConfirmation.setState({ unconfirmed: false });
  routeTo({});
});

afterEach(() => {
  vi.clearAllMocks();
});

const renderActivity = async () => {
  const rendered = renderWithProviders(<DashboardScreen />, { route: "/dashboard" });
  await userEvent.click(screen.getByRole("tab", { name: "My activity" }));

  return rendered;
};

describe("DashboardScreen", () => {
  it("dashboardScreen_opensOnTheFeed", async () => {
    renderWithProviders(<DashboardScreen />, { route: "/dashboard" });

    expect(screen.getByRole("tab", { name: "Feed" })).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByRole("tabpanel", { name: "Feed" })).toBeInTheDocument();
  });

  it("dashboardScreen_feedWithMyOwnAscent_doesNotLetMeKudoIt", async () => {
    const feedEntry = (ascentId: string, userId: string) => ({
      ...ascent,
      ascentId,
      userId,
      registeredAtUtc: "2026-12-22T10:00:00Z",
      kudosCount: 0,
      commentCount: 0,
      hasKudoed: false,
    });
    routeTo({
      feed: jsonResponse({ items: [feedEntry("mine", "u-1"), feedEntry("theirs", "u-2")], nextCursor: null }),
      ascents: jsonResponse([{ id: "mine" }, { id: "theirs" }]),
    });
    markAuthenticated(jwt({ sub: "u-1", email: "ana@peaker.app" }));
    renderWithProviders(<DashboardScreen />, { route: "/dashboard" });

    const [mine, theirs] = await screen.findAllByRole("article");
    expect(within(mine!).getByRole("button", { name: "Give kudos to this ascent" })).toBeDisabled();
    expect(within(theirs!).getByRole("button", { name: "Give kudos to this ascent" })).toBeEnabled();
    markAnonymous();
  });

  it("dashboardScreen_profileLoaded_greetsByName", async () => {
    renderWithProviders(<DashboardScreen />, { route: "/dashboard" });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Hello, Ana" }),
    ).toBeInTheDocument();
  });

  it("dashboardScreen_profileMissing_stillShowsASingleHeading", async () => {
    routeTo({ profile: jsonResponse({ title: "Profile.NotFound" }, 404) });

    renderWithProviders(<DashboardScreen />, { route: "/dashboard" });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Your activity" }),
    ).toBeInTheDocument();
  });

  it("dashboardScreen_statsLoaded_showsTheFiguresWithoutANote", async () => {
    await renderActivity();

    expect(await screen.findByText("12")).toBeInTheDocument();
    expect(screen.queryByText(/few seconds/)).not.toBeInTheDocument();
  });

  it("dashboardScreen_statsNotFound_announcesTheProfileIsBeingPrepared", async () => {
    routeTo({ stats: jsonResponse({ title: "Profile.NotFound" }, 404) });

    await renderActivity();

    expect(
      await screen.findByText("Preparing your profile…"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
  });

  it("dashboardScreen_failingStats_doNotHideTheAscents", async () => {
    routeTo({ stats: jsonResponse({ title: "Boom" }, 500) });

    await renderActivity();

    expect(await screen.findByText("Latest ascents")).toBeInTheDocument();
    expect(
      await screen.findByRole("alert", {}, { timeout: 10_000 }),
    ).toBeInTheDocument();
  }, 15_000);

  it("dashboardScreen_noAscents_offersTheFirstSummit", async () => {
    routeTo({ ascents: jsonResponse(recent([])) });

    await renderActivity();

    expect(
      await screen.findByText("You haven't logged a summit yet"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Log your first summit" }),
    ).toHaveAttribute("href", "/dashboard/ascents/new");
  });

  it("dashboardScreen_withAscents_linksEachOneToItsDetail", async () => {
    await renderActivity();

    expect(
      await screen.findByRole("link", { name: /Aneto/ }),
    ).toHaveAttribute("href", "/dashboard/ascents/a-1");
    expect(screen.getByRole("link", { name: "See them all" })).toHaveAttribute(
      "href",
      "/dashboard/ascents",
    );
  });

  it("dashboardScreen_ascentWithoutPhoto_showsThePeakImageFromTheCatalogue", async () => {
    routeTo({
      peaks: jsonResponse({ items: [{ id: ascent.peakId, imageUrl: "https://img/peak.jpg" }] }),
    });

    const { container } = await renderActivity();

    await screen.findByRole("link", { name: /Aneto/ });
    await waitFor(() =>
      expect(container.querySelector('img[src="https://img/peak.jpg"]')).not.toBeNull(),
    );
  });

  it("dashboardScreen_confirmedEmail_hidesTheBanner", async () => {
    await renderActivity();

    await screen.findByText("Latest ascents");

    expect(
      screen.queryByText(
        "Confirm your email address to start logging ascents.",
      ),
    ).toBeNull();
  });

  it("dashboardScreen_unconfirmedEmail_showsTheBannerAsStatus", async () => {
    useEmailConfirmation.setState({ unconfirmed: true });

    renderWithProviders(<DashboardScreen />, { route: "/dashboard" });

    expect(
      await screen.findByText(
        "Confirm your email address to start logging ascents.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("dashboardScreen_always_offersTheShortcutToLogASummit", async () => {
    renderWithProviders(<DashboardScreen />, { route: "/dashboard" });

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(
      screen.getByRole("link", { name: "Log a summit" }),
    ).toHaveAttribute("href", "/dashboard/ascents/new");
  });
});
