import { ArrowLeftIcon } from "lucide-react";
import { useParams, useSearchParams } from "react-router";
import { useTranslations } from "use-intl";
import { NotFoundScreen } from "@/app/NotFoundScreen";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { FollowListPagination } from "@/components/features/social/FollowListPagination";
import { FollowListRowAction } from "@/components/features/social/FollowListRowAction";
import { ProfileCard, ProfileCardFallback } from "@/components/features/social/ProfileCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { useProfileCards } from "@/hooks/useProfileCards";
import { Link } from "@/i18n/navigation";
import { ApiError } from "@/lib/api/client";
import { useSessionState } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { toProfileCard } from "@/lib/social/profileAccess";
import type { FollowListItemResponse, PublicProfileResponse } from "@/types/api";
import { parsePage, useClimberProfile, useFollowList, type FollowListTab } from "./climberQueries";

const tabs: readonly FollowListTab[] = ["followers", "following"];

const ownerActionOf = { followers: "removeFollower", following: "unfollow" } as const;

const FollowListTabs = ({ slug, active }: { slug: string; active: FollowListTab }) => {
  const t = useTranslations("social.lists");

  return (
    <nav aria-label={t("tabsLabel")} className="flex gap-2 border-b border-border">
      {tabs.map((tab) => (
        <Link
          key={tab}
          href={`/climbers/${slug}/${tab}`}
          aria-current={tab === active ? "page" : undefined}
          className={cn(
            "-mb-px flex min-h-11 items-center border-b-2 px-3 text-sm",
            tab === active ? "border-primary font-medium" : "border-transparent text-muted-foreground",
          )}
        >
          {t(`tabs.${tab}`)}
        </Link>
      ))}
    </nav>
  );
};

interface FollowRowsProps {
  items: readonly FollowListItemResponse[];
  ownerAction: "removeFollower" | "unfollow" | undefined;
}

const FollowRows = ({ items, ownerAction }: FollowRowsProps) => {
  const t = useTranslations("social.lists");
  const { data: cards, isError } = useProfileCards(items.map((item) => item.userId));

  return (
    <>
      <p aria-live="polite" className="text-sm leading-relaxed text-destructive empty:hidden">
        {isError ? t("cardsUnavailable") : ""}
      </p>
      <ul className="flex flex-col gap-3">
        {items.map((item) => {
          const card = cards?.get(item.userId);

          if (!card) {
            return cards ? null : <ProfileCardFallback key={item.userId} />;
          }

          const action = ownerAction ? (
            <FollowListRowAction action={ownerAction} userId={card.userId} displayName={card.displayName} />
          ) : undefined;

          return <ProfileCard key={item.userId} card={card} actions={action} />;
        })}
      </ul>
    </>
  );
};

const FollowListBody = ({ profile, tab, page }: { profile: PublicProfileResponse; tab: FollowListTab; page: number }) => {
  const t = useTranslations("social.lists");
  const toMessage = useProblemMessage();
  const { session } = useSessionState();
  const list = useFollowList(tab, profile.userId, page);
  const ownerAction = session?.userId === profile.userId ? ownerActionOf[tab] : undefined;

  if (list.isPending) {
    return <Skeleton aria-hidden className="h-40 w-full" />;
  }

  if (list.isError) {
    return list.error instanceof ApiError && list.error.problem.status === 404 ? (
      <EmptyState title={t(`empty.${tab}`)} />
    ) : (
      <ErrorState message={toMessage(list.error)} onRetry={() => void list.refetch()} />
    );
  }

  return (
    <>
      {list.data.items.length === 0 ? (
        <EmptyState title={t(`empty.${tab}`)} />
      ) : (
        <FollowRows items={list.data.items} ownerAction={ownerAction} />
      )}
      <FollowListPagination page={page} totalPages={list.data.totalPages} path={`/climbers/${profile.slug}/${tab}`} />
    </>
  );
};

export const FollowListScreen = ({ tab }: { tab: FollowListTab }) => {
  const t = useTranslations("social.lists");
  const { slug = "" } = useParams();
  const [searchParams] = useSearchParams();
  const page = parsePage(searchParams.get("page"));
  const profile = useClimberProfile(slug);
  const toMessage = useProblemMessage();

  if (profile.isError) {
    return profile.error instanceof ApiError && profile.error.problem.status === 404 ? (
      <NotFoundScreen />
    ) : (
      <main className="flex-1 p-6">
        <ErrorState message={toMessage(profile.error)} onRetry={() => void profile.refetch()} />
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      {profile.isPending ? (
        <Skeleton aria-hidden className="h-28 w-full" />
      ) : (
        <>
          <h1 className="sr-only">{t(`heading.${tab}`, { name: profile.data.displayName })}</h1>
          <Link href={`/climbers/${slug}`} className="flex items-center gap-2 text-sm text-muted-foreground">
            <ArrowLeftIcon aria-hidden className="size-4 rtl:-scale-x-100" />
            {t("back", { name: profile.data.displayName })}
          </Link>
          <ul>
            <ProfileCard card={toProfileCard(profile.data)} />
          </ul>
          <FollowListTabs slug={slug} active={tab} />
          <FollowListBody key={`${tab}-${page}`} profile={profile.data} tab={tab} page={page} />
        </>
      )}
    </main>
  );
};
