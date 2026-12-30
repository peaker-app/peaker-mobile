import { LockIcon } from "lucide-react";
import { useParams } from "react-router";
import { useTranslations } from "use-intl";
import { NotFoundScreen } from "@/app/NotFoundScreen";
import { ErrorState } from "@/components/feedback/ErrorState";
import { ProfileBadges } from "@/components/features/challenges/ProfileBadges";
import { HiddenContentBanner } from "@/components/features/moderation/HiddenContentBanner";
import { ProfileAscentTabs } from "@/components/features/profile/ProfileAscentTabs";
import { ProfileHeader } from "@/components/features/profile/ProfileHeader";
import { StatsGrid } from "@/components/features/profile/StatsGrid";
import { BlockedProfileNotice } from "@/components/features/social/BlockedProfileNotice";
import { FollowButton } from "@/components/features/social/FollowButton";
import { FollowCounts } from "@/components/features/social/FollowCounts";
import { FollowSignInLink } from "@/components/features/social/FollowSignInLink";
import { ProfileActionsMenu } from "@/components/features/social/ProfileActionsMenu";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { ApiError } from "@/lib/api/client";
import { useSessionState } from "@/lib/auth/session";
import type { ProfileStatsResponse, PublicProfileResponse, RelationshipSummaryResponse } from "@/types/api";
import { PublicAscentsList } from "./PublicAscentsList";
import { useClimberProfile, useRelationshipSummary } from "./climberQueries";

const PublicProfileSkeleton = () => (
  <div className="flex flex-col gap-6">
    <Skeleton className="h-28 w-full" />
    <Skeleton className="h-40 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
);

interface ProfileParts {
  profile: PublicProfileResponse;
  summary: RelationshipSummaryResponse | undefined;
}

const FollowAction = ({ profile, summary }: ProfileParts) => {
  const t = useTranslations("social.follow");
  const { status } = useSessionState();

  if (status === "anonymous") {
    return <FollowSignInLink slug={profile.slug} visibility={profile.visibility} />;
  }

  if (status !== "authenticated" || !summary?.relationship) {
    return null;
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-start gap-2">
        <FollowButton
          key={summary.relationship}
          userId={profile.userId}
          displayName={profile.displayName}
          visibility={profile.visibility}
          relationship={summary.relationship}
        />
        <ProfileActionsMenu userId={profile.userId} displayName={profile.displayName} relationship={summary.relationship} />
      </div>
      {summary.relationship === "FollowsYou" ? <Badge variant="neutral">{t("followsYou")}</Badge> : null}
    </div>
  );
};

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

const OpenProfileSections = ({ profile, stats, slug }: { profile: PublicProfileResponse; stats: ProfileStatsResponse; slug: string }) => {
  const t = useTranslations("profile.public");
  const statsT = useTranslations("stats");

  return (
    <>
      <StatsGrid stats={stats} note={statsT("publicOnly")} />
      <ProfileBadges userId={profile.userId} />
      <section className="flex flex-col gap-4">
        <h2 className="text-lg leading-relaxed font-semibold text-start">{t("ascentsHeading")}</h2>
        <ProfileAscentTabs userId={profile.userId} ascents={<PublicAscentsList userId={profile.userId} slug={slug} />} />
      </section>
    </>
  );
};

const PublicProfile = ({ profile, slug }: { profile: PublicProfileResponse; slug: string }) => {
  const { data: summary } = useRelationshipSummary(profile.userId);

  if (profile.blockedByViewer) {
    return (
      <div className="flex flex-col gap-6">
        <ProfileHeader profile={profile} />
        <BlockedProfileNotice userId={profile.userId} displayName={profile.displayName} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-4">
        <ProfileHeader profile={profile} />
        <FollowAction profile={profile} summary={summary} />
      </div>
      {profile.moderationStatus === "Hidden" ? <HiddenContentBanner kind="profile" /> : null}
      {summary ? (
        <FollowCounts
          slug={profile.slug}
          followersCount={summary.followersCount}
          followingCount={summary.followingCount}
          linkable={profile.stats !== null}
        />
      ) : null}
      {profile.stats ? <OpenProfileSections profile={profile} stats={profile.stats} slug={slug} /> : <ClosedProfileNotice />}
    </div>
  );
};

export const PublicProfileScreen = () => {
  const { slug = "" } = useParams();
  const toMessage = useProblemMessage();
  const profile = useClimberProfile(slug);

  if (profile.isError) {
    const problem = profile.error instanceof ApiError ? profile.error.problem : undefined;

    if (problem?.status === 404) {
      return <NotFoundScreen />;
    }

    return (
      <main className="flex-1 p-6">
        <ErrorState message={toMessage(profile.error)} onRetry={() => void profile.refetch()} />
      </main>
    );
  }

  return (
    <main className="flex-1 p-6">
      {profile.isPending ? <PublicProfileSkeleton /> : <PublicProfile profile={profile.data} slug={slug} />}
    </main>
  );
};
