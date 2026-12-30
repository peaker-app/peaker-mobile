import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { jsonResponse } from "@/test/authHarness";
import { renderWithProviders } from "@/test/renderWithProviders";
import { ChallengesScreen } from "./ChallengesScreen";

const fetchMock = vi.spyOn(globalThis, "fetch");

afterEach(() => {
  vi.clearAllMocks();
});

describe("ChallengesScreen", () => {
  it("challengesScreen_withoutChallenges_saysThereAreNoneThisMonth", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse([])));

    renderWithProviders(<ChallengesScreen />, { route: "/dashboard/challenges" });

    expect(screen.getByRole("heading", { level: 1, name: "Challenges" })).toBeInTheDocument();
    expect(await screen.findByText("There are no challenges this month.")).toBeInTheDocument();
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/social/challenges");
  });
});
