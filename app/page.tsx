import { DashboardHeader } from "@/components/DashboardHeader";
import { HeroSection } from "@/components/HeroSection";
import { getCurrentUserFromCookies } from "@/lib/auth";
import { ChatWidgetProvider } from "@/components/providers/ChatWidgetProvider";
import { ChatLauncher } from "@/components/ChatLauncher";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUserFromCookies();

  return (
    <ChatWidgetProvider>
      <main className="min-h-screen bg-brand-bg">
        <DashboardHeader />
        <HeroSection />
      </main>
      <ChatLauncher />
    </ChatWidgetProvider>
  );
}
