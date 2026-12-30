import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "@/test/renderWithProviders";
import { NoticeScreen } from "./NoticeScreen";

describe("NoticeScreen", () => {
  it("noticeScreen_explainsTheNoticeAndLinksToThePrivacyPolicy", () => {
    renderWithProviders(<NoticeScreen />, { route: "/legal/report" });

    expect(screen.getByRole("heading", { level: 1, name: "Report illegal content" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /privacy/i })).toHaveAttribute("href", "/legal/privacy");
    expect(screen.getByRole("button", { name: /send/i })).toBeInTheDocument();
  });
});
