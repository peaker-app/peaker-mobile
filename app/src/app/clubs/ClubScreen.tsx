import { useParams } from "react-router";
import { ClubView } from "@/components/features/clubs/ClubView";
import { useSessionState } from "@/lib/auth/session";
import { ClubLoader } from "./ClubLoader";

export const ClubScreen = () => {
  const { slug = "" } = useParams();
  const { session } = useSessionState();

  return (
    <ClubLoader slug={slug}>
      {(club) => (
        <main className="flex-1 p-6">
          <ClubView club={club} viewerId={session?.userId} />
        </main>
      )}
    </ClubLoader>
  );
};
