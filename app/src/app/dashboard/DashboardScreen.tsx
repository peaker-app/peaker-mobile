import { UnconfirmedEmailBanner } from "@/components/features/dashboard/UnconfirmedEmailBanner";
import { DashboardGreeting } from "./DashboardGreeting";
import { DashboardStats } from "./DashboardStats";
import { RecentAscents } from "./RecentAscents";
import { SocialShortcuts } from "./SocialShortcuts";

export const DashboardScreen = () => (
  <main className="flex flex-1 flex-col gap-6 p-6">
    <DashboardGreeting />
    <SocialShortcuts />
    <UnconfirmedEmailBanner />
    <DashboardStats />
    <RecentAscents />
  </main>
);
