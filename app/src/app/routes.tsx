import { Route, Routes } from "react-router";
import { usePushNotifications } from "./push/usePushNotifications";
import { useAppUrlOpen } from "./useAppUrlOpen";
import { IndexRedirect } from "./IndexRedirect";
import { NotFoundScreen } from "./NotFoundScreen";
import { RequireAnonymous } from "./RequireAnonymous";
import { RequireSession } from "./RequireSession";
import { TabShell } from "./TabShell";
import { AccountScreen } from "./account/AccountScreen";
import { PublicAscentScreen } from "./ascents/PublicAscentScreen";
import { ClimbersScreen } from "./climbers/ClimbersScreen";
import { ClubScreen } from "./clubs/ClubScreen";
import { ClubsScreen } from "./clubs/ClubsScreen";
import { ClubMembersScreen } from "./dashboard/clubs/ClubMembersScreen";
import { EditClubScreen } from "./dashboard/clubs/EditClubScreen";
import { MyClubsScreen } from "./dashboard/clubs/MyClubsScreen";
import { NewClubScreen } from "./dashboard/clubs/NewClubScreen";
import { FollowListScreen } from "./climbers/FollowListScreen";
import { PublicProfileScreen } from "./climbers/PublicProfileScreen";
import { AuthLayout } from "./auth/AuthLayout";
import { ConfirmEmailScreen } from "./auth/ConfirmEmailScreen";
import { LoginScreen } from "./auth/LoginScreen";
import { RegisterScreen } from "./auth/RegisterScreen";
import { ResendConfirmationScreen } from "./auth/ResendConfirmationScreen";
import { DashboardScreen } from "./dashboard/DashboardScreen";
import { ChallengesScreen } from "./dashboard/challenges/ChallengesScreen";
import { NotificationsScreen } from "./dashboard/notifications/NotificationsScreen";
import { RequestsScreen } from "./dashboard/requests/RequestsScreen";
import { BlockedScreen } from "./dashboard/settings/BlockedScreen";
import { AscentDetailScreen } from "./dashboard/ascents/AscentDetailScreen";
import { EditAscentScreen } from "./dashboard/ascents/EditAscentScreen";
import { MyAscentsScreen } from "./dashboard/ascents/MyAscentsScreen";
import { NewAscentScreen } from "./dashboard/ascents/NewAscentScreen";
import { CollectionDetailScreen } from "./dashboard/collections/CollectionDetailScreen";
import { CollectionsScreen } from "./dashboard/collections/CollectionsScreen";
import { LegalScreen } from "./legal/LegalScreen";
import { NoticeScreen } from "./legal/NoticeScreen";
import { MostClimbedScreen } from "./peaks/MostClimbedScreen";
import { NearbyPeaksScreen } from "./peaks/NearbyPeaksScreen";
import { PeakDetailScreen } from "./peaks/PeakDetailScreen";
import { PeaksScreen } from "./peaks/PeaksScreen";
import { ProfileSettingsScreen } from "./dashboard/settings/ProfileSettingsScreen";

const shellRoutes = (
  <Route element={<TabShell />}>
    <Route index element={<IndexRedirect />} />
    <Route path="peaks" element={<PeaksScreen />} />
    <Route path="peaks/nearby" element={<NearbyPeaksScreen />} />
    <Route path="peaks/most-climbed" element={<MostClimbedScreen />} />
    <Route path="peaks/:id" element={<PeakDetailScreen />} />
    <Route path="ascents/:id" element={<PublicAscentScreen />} />
    <Route path="climbers" element={<ClimbersScreen />} />
    <Route path="clubs" element={<ClubsScreen />} />
    <Route path="clubs/:slug" element={<ClubScreen />} />
    <Route path="climbers/:slug" element={<PublicProfileScreen />} />
    <Route path="climbers/:slug/followers" element={<FollowListScreen tab="followers" />} />
    <Route path="climbers/:slug/following" element={<FollowListScreen tab="following" />} />
    <Route path="legal/notice" element={<LegalScreen id="notice" />} />
    <Route path="legal/privacy" element={<LegalScreen id="privacy" />} />
    <Route path="legal/cookies" element={<LegalScreen id="cookies" />} />
    <Route path="legal/terms" element={<LegalScreen id="terms" />} />
    <Route path="legal/report" element={<NoticeScreen />} />
    <Route element={<RequireSession />}>
      <Route path="dashboard" element={<DashboardScreen />} />
      <Route path="dashboard/ascents" element={<MyAscentsScreen />} />
      <Route path="dashboard/ascents/new" element={<NewAscentScreen />} />
      <Route path="dashboard/ascents/:id" element={<AscentDetailScreen />} />
      <Route
        path="dashboard/ascents/:id/edit"
        element={<EditAscentScreen />}
      />
      <Route path="dashboard/collections" element={<CollectionsScreen />} />
      <Route
        path="dashboard/collections/:id"
        element={<CollectionDetailScreen />}
      />
      <Route
        path="dashboard/settings/profile"
        element={<ProfileSettingsScreen />}
      />
      <Route path="dashboard/settings/account" element={<AccountScreen />} />
      <Route path="dashboard/settings/blocked" element={<BlockedScreen />} />
      <Route path="dashboard/requests" element={<RequestsScreen />} />
      <Route path="dashboard/challenges" element={<ChallengesScreen />} />
      <Route path="dashboard/notifications" element={<NotificationsScreen />} />
      <Route path="dashboard/clubs" element={<MyClubsScreen />} />
      <Route path="dashboard/clubs/new" element={<NewClubScreen />} />
      <Route path="dashboard/clubs/:slug/edit" element={<EditClubScreen />} />
      <Route path="dashboard/clubs/:slug/members" element={<ClubMembersScreen />} />
    </Route>
  </Route>
);

const authRoutes = (
  <Route element={<AuthLayout />}>
    <Route element={<RequireAnonymous />}>
      <Route path="/login" element={<LoginScreen />} />
      <Route path="/register" element={<RegisterScreen />} />
    </Route>
    <Route path="/confirm-email" element={<ConfirmEmailScreen />} />
    <Route element={<RequireSession />}>
      <Route
        path="/confirm-email/pending"
        element={<ResendConfirmationScreen />}
      />
    </Route>
  </Route>
);

export const AppRoutes = () => {
  useAppUrlOpen();
  usePushNotifications();

  return (
    <Routes>
      {shellRoutes}
      {authRoutes}
      <Route path="*" element={<NotFoundScreen />} />
    </Routes>
  );
};
