import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";

const apiFetch = vi.fn();
const toastSuccess = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  Link: ({ href, children, ...rest }: { href: unknown; children: ReactNode }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

vi.mock("sonner", () => ({
  toast: { success: (message: string) => toastSuccess(message), error: vi.fn() },
}));

const { ReportButton } = await import("./ReportButton");

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  </IntlWrapper>
);

const problem = (status: number, title?: string, errors?: Record<string, string[]>) =>
  new ApiError({ status, title, errors });

beforeEach(() => {
  apiFetch.mockResolvedValue({});
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("ReportDialog", () => {
  const openReport = async () => {
    render(<ReportButton target={{ type: "Photo", id: "p1", ascentId: "a1" }} label="Report photo" />, {
      wrapper: Wrapper,
    });
    await userEvent.click(screen.getByRole("button", { name: "Report photo" }));

    return screen.findByRole("dialog", { name: "Report this photo" });
  };

  it("reportDialog_withoutReason_asksForOneAndSendsNothing", async () => {
    const dialog = await openReport();

    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));

    expect(within(dialog).getByText("Choose a reason.")).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("reportDialog_filed_sendsTheTargetThenClosesWithAToast", async () => {
    const dialog = await openReport();

    await userEvent.click(within(dialog).getByRole("radio", { name: "Spam or unwanted advertising" }));
    await userEvent.type(within(dialog).getByLabelText("Details (optional)"), "Shop ad");
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(apiFetch).toHaveBeenCalledWith("social/reports", {
      method: "POST",
      body: JSON.stringify({ targetType: "Photo", targetId: "p1", ascentId: "a1", reason: "Spam", details: "Shop ad" }),
    });
    expect(toastSuccess).toHaveBeenCalledWith("Report sent. Thanks for letting us know.");
  });

  it.each([
    [problem(409, "Report.AlreadyFiled"), "You'd already reported this content. We're reviewing it."],
    [problem(429, "Report.RateLimited"), "You've sent a lot of reports in a short time. Try again in a while."],
  ])("reportDialog_expectedRefusal_isShownInline", async (error, message) => {
    apiFetch.mockRejectedValue(error);
    const dialog = await openReport();

    await userEvent.click(within(dialog).getByRole("radio", { name: "Harassment or bullying" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));

    expect(await within(dialog).findByRole("status")).toHaveTextContent(message);
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("reportDialog_targetGone_showsTheTranslatedError", async () => {
    apiFetch.mockRejectedValue(problem(404, "Report.TargetNotFound"));
    const dialog = await openReport();

    await userEvent.click(within(dialog).getByRole("radio", { name: "Something else" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "That content no longer exists or you can no longer see it.",
    );
  });
});
