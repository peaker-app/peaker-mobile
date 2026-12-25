import { useQuery } from "@tanstack/react-query";
import { LockIcon } from "lucide-react";
import { useParams } from "react-router";
import { useTranslations } from "use-intl";
import { NotFoundScreen } from "@/app/NotFoundScreen";
import { ErrorState } from "@/components/feedback/ErrorState";
import { ProfileHeader } from "@/components/features/profile/ProfileHeader";
import { StatsGrid } from "@/components/features/profile/StatsGrid";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { ApiError, apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { ProfileStatsResponse, PublicProfileResponse } from "@/types/api";
import { PublicAscentsList } from "./PublicAscentsList";

const publicStaleTime = 300_000;

const PublicProfileSkeleton = () => (
  <div className="flex flex-col gap-6">
    <Skeleton className="h-28 w-full" />
    <Skeleton className="h-40 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
);

const ClosedProfileNotice = () => {
  const t = useTranslations("profile.closed");

  return (
    <Alert>
      <LockIcon aria-hidden />
      <div className="flex flex-col gap-1">
        <AlertTitle>{t("title")}</AlertTitle>
        <AlertDescription>{t("description")}</AlertDescription>
      </div>
    </Alert>
  );
};

const OpenProfileSections = ({
  profile,
  stats,
  slug,
}: {
  profile: PublicProfileResponse;
  stats: ProfileStatsResponse;
  slug: string;
}) => {
  const t = useTranslations("profile.public");
  const statsT = useTranslations("stats");

  return (
    <>
      <StatsGrid stats={stats} note={statsT("publicOnly")} />

      <section className="flex flex-col gap-4">
        <h2 className="text-lg leading-relaxed font-semibold text-start">
          {t("ascentsHeading")}
        </h2>
        <PublicAscentsList userId={profile.userId} slug={slug} />
      </section>
    </>
  );
};

const PublicProfile = ({
  profile,
  slug,
}: {
  profile: PublicProfileResponse;
  slug: string;
}) => (
  <div className="flex flex-col gap-6">
    <ProfileHeader profile={profile} />
    {profile.stats ? (
      <OpenProfileSections profile={profile} stats={profile.stats} slug={slug} />
    ) : (
      <ClosedProfileNotice />
    )}
  </div>
);

export const PublicProfileScreen = () => {
  const { slug = "" } = useParams();
  const toMessage = useProblemMessage();

  const profile = useQuery({
    queryKey: ["climber", slug],
    queryFn: () =>
      apiFetch<PublicProfileResponse>(endpoints.profiles.bySlug(slug)),
    retry: shouldRetry,
    staleTime: publicStaleTime,
  });

  if (profile.isError) {
    const problem =
      profile.error instanceof ApiError ? profile.error.problem : undefined;

    if (problem?.status === 404) {
      return <NotFoundScreen />;
    }

    return (
      <main className="flex-1 p-6">
        <ErrorState
          message={toMessage(profile.error)}
          onRetry={() => void profile.refetch()}
        />
      </main>
    );
  }

  return (
    <main className="flex-1 p-6">
      {profile.isPending ? (
        <PublicProfileSkeleton />
      ) : (
        <PublicProfile profile={profile.data} slug={slug} />
      )}
    </main>
  );
};
