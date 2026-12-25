import { useMemo, type ComponentProps } from "react";
import { Link as RouterLink, useLocation, useNavigate } from "react-router";
import { queryClient } from "@/lib/queryClient";

export type Href = string | { pathname: string; query?: Record<string, string> };

export interface NavigateOptions {
  scroll?: boolean;
}

export const toPath = (href: Href): string => {
  if (typeof href === "string") {
    return href;
  }

  const search = new URLSearchParams(href.query).toString();

  return search ? `${href.pathname}?${search}` : href.pathname;
};

type LinkProps = Omit<ComponentProps<typeof RouterLink>, "to"> & { href: Href };

export const Link = ({ href, ...props }: LinkProps) => (
  <RouterLink to={toPath(href)} {...props} />
);

export const usePathname = (): string => useLocation().pathname;

export interface Router {
  push: (href: Href, options?: NavigateOptions) => void;
  replace: (href: Href, options?: NavigateOptions) => void;
  back: () => void;
  refresh: () => void;
}

export const useRouter = (): Router => {
  const navigate = useNavigate();

  return useMemo(
    () => ({
      push: (href: Href) => void navigate(toPath(href)),
      replace: (href: Href) => void navigate(toPath(href), { replace: true }),
      back: () => void navigate(-1),
      refresh: () => void queryClient.invalidateQueries(),
    }),
    [navigate],
  );
};
