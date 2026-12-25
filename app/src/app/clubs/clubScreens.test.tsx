import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionState } from "@/lib/auth/sessionStore";
import { jsonResponse } from "@/test/authHarness";
import { renderWithProviders } from "@/test/renderWithProviders";
import type { ClubDetailResponse, ClubRole } from "@/types/api";

const sessionState = vi.fn<() => SessionState>();

vi.mock("@/lib/auth/session", async () => ({
  ...(await vi.importActual<typeof import("@/lib/auth/session")>("@/lib/auth/session")),
  useSessionState: () => sessionState(),
}));

vi.mock("@/lib/native/camera", () => ({
  picker: {
    takePhoto: vi.fn().mockResolvedValue({ status: "cancelled" }),
    chooseFromGallery: vi.fn().mockResolvedValue({ status: "cancelled" }),
  },
}));

const { ClubsScreen } = await import("./ClubsScreen");
const { ClubScreen } = await import("./ClubScreen");
const { MyClubsScreen } = await import("@/app/dashboard/clubs/MyClubsScreen");
const { NewClubScreen } = await import("@/app/dashboard/clubs/NewClubScreen");
const { EditClubScreen } = await import("@/app/dashboard/clubs/EditClubScreen");
const { ClubMembersScreen } = await import("@/app/dashboard/clubs/ClubMembersScreen");

const signedIn: SessionState = { status: "authenticated", session: { userId: "u-1", email: "ana@peaker.app" } };

const club = (myRole: ClubRole | null = null): ClubDetailResponse => ({
  id: "c-1",
  slug: "cumbres",
  name: "Cumbres Pirenaicas",
  avatarUrl: null,
  visibility: "Public",
  joinPolicy: "Open",
  memberCount: 3,
  isHidden: false,
  description: "Salidas cada domingo.",
  myRole,
  myStatus: myRole ? "Active" : null,
  isCardOnly: false,
  totalAscents: 4,
  distinctPeaks: 2,
});

const fetchMock = vi.spyOn(globalThis, "fetch");

const serve = (detail: () => Response) =>
  fetchMock.mockImplementation((input) => {
    const url = String(input);

    if (url.includes("/social/clubs/cumbres")) {
      return Promise.resolve(detail());
    }

    if (url.includes("/social/clubs/mine")) {
      return Promise.resolve(jsonResponse({ memberships: [], pendingRequests: [] }));
    }

    if (url.includes("/club-invitations") || url.includes("/challenges") || url.includes("/profiles/cards")) {
      return Promise.resolve(jsonResponse([]));
    }

    if (url.includes("/activity")) {
      return Promise.resolve(jsonResponse({ items: [], nextCursor: null }));
    }

    return Promise.resolve(jsonResponse({ items: [], page: 1, size: 20, totalCount: 0, totalPages: 0 }));
  });

const renderAt = (route: string) =>
  renderWithProviders(
    <Routes>
      <Route path="/clubs" element={<ClubsScreen />} />
      <Route path="/clubs/:slug" element={<ClubScreen />} />
      <Route path="/dashboard/clubs" element={<MyClubsScreen />} />
      <Route path="/dashboard/clubs/new" element={<NewClubScreen />} />
      <Route path="/dashboard/clubs/:slug/edit" element={<EditClubScreen />} />
      <Route path="/dashboard/clubs/:slug/members" element={<ClubMembersScreen />} />
    </Routes>,
    { route },
  );

beforeEach(() => {
  sessionState.mockReturnValue(signedIn);
  serve(() => jsonResponse(club()));
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("club screens", () => {
  it("clubsScreen_offersToCreateAClubAndReadsTheSearch", async () => {
    renderAt("/clubs?q=cumbres");

    expect(screen.getByRole("heading", { level: 1, name: "Clubs" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create club" })).toHaveAttribute("href", "/dashboard/clubs/new");
    expect(await screen.findByDisplayValue("cumbres")).toBeInTheDocument();
  });

  it("clubScreen_showsTheClubWithItsTabs", async () => {
    renderAt("/clubs/cumbres");

    expect(await screen.findByRole("heading", { level: 1, name: "Cumbres Pirenaicas" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Ranking" })).toBeInTheDocument();
  });

  it("clubScreen_unknownClub_isNotFound", async () => {
    serve(() => jsonResponse({ status: 404, title: "Club.NotFound" }, 404));

    renderAt("/clubs/cumbres");

    expect(await screen.findByText("404")).toBeInTheDocument();
  });

  it("clubScreen_failure_offersToRetry", async () => {
    serve(() => jsonResponse({ status: 400, title: "General.Validation" }, 400));

    renderAt("/clubs/cumbres");

    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("myClubsScreen_offersToFindAndCreateClubs", async () => {
    renderAt("/dashboard/clubs");

    expect(screen.getByRole("heading", { level: 1, name: "My clubs" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Find clubs" })[0]).toHaveAttribute("href", "/clubs");
  });

  it("newClubScreen_rendersTheForm", () => {
    renderAt("/dashboard/clubs/new");

    expect(screen.getByRole("heading", { level: 1, name: "Create club" })).toBeInTheDocument();
  });

  it("editClubScreen_owner_canChangeTheAvatarAndDeleteTheClub", async () => {
    serve(() => jsonResponse(club("Owner")));

    renderAt("/dashboard/clubs/cumbres/edit");

    expect(await screen.findByRole("heading", { level: 1, name: "Edit club" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take a photo" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /delete/i }).length).toBeGreaterThan(0);
  });

  it("editClubScreen_memberWhoCannotManage_isNotFound", async () => {
    serve(() => jsonResponse(club("Member")));

    renderAt("/dashboard/clubs/cumbres/edit");

    expect(await screen.findByText("404")).toBeInTheDocument();
  });

  it("clubMembersScreen_admin_managesTheMembers", async () => {
    serve(() => jsonResponse(club("Admin")));

    renderAt("/dashboard/clubs/cumbres/members");

    expect(await screen.findByRole("heading", { level: 1, name: "Members and requests" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cumbres Pirenaicas" })).toHaveAttribute("href", "/clubs/cumbres");
  });
});
