import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";
import { useTranslations } from "use-intl";
import { NotFoundScreen } from "@/app/NotFoundScreen";
import { ErrorState } from "@/components/feedback/ErrorState";
import { ConditionsSummary } from "@/components/features/ascents/ConditionsSummary";
import { PhotoGallery } from "@/components/features/ascents/PhotoGallery";
import { CommentThread } from "@/components/features/comments/CommentThread";
import { CompanionTags } from "@/components/features/companions/CompanionTags";
import { ReportButton } from "@/components/features/moderation/ReportButton";
import { KudosButton } from "@/components/features/social/KudosButton";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { Link } from "@/i18n/navigation";
import { ApiError, apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { isRetryable } from "@/lib/api/problem";
import { useSessionState } from "@/lib/auth/sessionStore";
import { kudoModeFor } from "@/lib/social/kudos";
import { useKudoSummary } from "./kudoQueries";
import type { AscentResponse, PublicProfileResponse } from "@/types/api";
import { AscentHeadline } from "./AscentHeadline";
import { AscentNotes } from "./AscentNotes";

const publicStaleMs = 300_000;

const PublicAscentSkeleton = () => (
  <div className="flex flex-col gap-6">
    <Skeleton className="h-8 w-2/3" />
    <Skeleton className="h-48 w-full" />
    <Skeleton className="h-32 w-full" />
  </div>
);

const AuthorLink = ({ userId }: { userId: string }) => {
  const t = useTranslations("ascents.public");

  const author = useQuery({
    queryKey: ["profile", "byUser", userId],
    queryFn: () =>
      apiFetch<PublicProfileResponse>(endpoints.profiles.byUserId(userId)),
    retry: shouldRetry,
    staleTime: publicStaleMs,
  });

  if (!author.data) {
    return null;
  }

  return (
    <Link
      href={`/climbers/${author.data.slug}`}
      className="text-start font-medium hover:underline"
    >
      {t("byClimber", { name: author.data.displayName })}
    </Link>
  );
};

const OwnerActions = ({ ascent }: { ascent: AscentResponse }) => {
  const t = useTranslations("ascents.detail");
  const { session } = useSessionState();

  if (session?.userId !== ascent.userId) {
    return null;
  }

  return (
    <Button asChild variant="outline" className="self-start">
      <Link href={`/dashboard/ascents/${ascent.id}/edit`}>{t("edit")}</Link>
    </Button>
  );
};

const PublicAscentActions = ({ ascent, viewerId }: { ascent: AscentResponse; viewerId?: string }) => {
  const report = useTranslations("moderation.report");
  const { data: kudos } = useKudoSummary(ascent.id);
  const mode = kudoModeFor(ascent.userId, viewerId);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {kudos ? <KudosButton ascentId={ascent.id} initial={kudos} mode={mode} signInNext={`/ascents/${ascent.id}`} /> : null}
      {mode === "member" ? <ReportButton target={{ type: "Ascent", id: ascent.id }} label={report("ascentTrigger")} /> : null}
    </div>
  );
};

const PublicAscent = ({ ascent }: { ascent: AscentResponse }) => {
  const t = useTranslations("ascents.public");
  const { session } = useSessionState();

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb
        steps={[{ label: t("breadcrumb") }, { label: ascent.peakName }]}
      />

      <header className="flex flex-col gap-2">
        <AscentHeadline
          peakName={ascent.peakName}
          peakAltitudeMeters={ascent.peakAltitudeMeters}
          ascentDate={ascent.ascentDate}
        />
        <AuthorLink userId={ascent.userId} />
        <OwnerActions ascent={ascent} />
      </header>

      <PhotoGallery
        photos={ascent.photos}
        peakName={ascent.peakName}
        reportableAscentId={kudoModeFor(ascent.userId, session?.userId) === "member" ? ascent.id : undefined}
      />
      <PublicAscentActions ascent={ascent} viewerId={session?.userId} />
      <CompanionTags ascentId={ascent.id} companionIds={ascent.companionIds} viewerId={session?.userId} />
      <AscentNotes ascent={ascent} />
      <ConditionsSummary conditions={ascent.conditions} />

      <Link
        href={`/peaks/${ascent.peakId}`}
        className="text-start font-medium hover:underline"
      >
        {t("viewPeak")}
      </Link>
      <CommentThread
        ascentId={ascent.id}
        mode={session ? "member" : "anonymous"}
        signInNext={`/ascents/${ascent.id}`}
      />
    </div>
  );
};

export const PublicAscentScreen = () => {
  const { id = "" } = useParams();
  const toMessage = useProblemMessage();

  const ascent = useQuery({
    queryKey: ["ascent", id],
    queryFn: () => apiFetch<AscentResponse>(endpoints.ascents.byId(id)),
    retry: shouldRetry,
    staleTime: publicStaleMs,
  });

  if (ascent.isError) {
    const problem =
      ascent.error instanceof ApiError ? ascent.error.problem : undefined;

    if (problem?.status === 404) {
      return <NotFoundScreen />;
    }

    return (
      <main className="flex-1 p-6">
        <ErrorState
          message={toMessage(ascent.error)}
          onRetry={
            !problem || isRetryable(problem)
              ? () => void ascent.refetch()
              : undefined
          }
        />
      </main>
    );
  }

  return (
    <main className="flex-1 p-6">
      {ascent.isPending ? (
        <PublicAscentSkeleton />
      ) : (
        <PublicAscent ascent={ascent.data} />
      )}
    </main>
  );
};
