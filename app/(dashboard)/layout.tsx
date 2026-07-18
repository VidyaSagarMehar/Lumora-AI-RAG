"use client";

import { usePathname } from "next/navigation";
import { DashboardHeader } from "@/components/DashboardHeader";
import { ChatLauncher } from "@/components/ChatLauncher";
import { ChatWidgetProvider } from "@/components/providers/ChatWidgetProvider";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isDoubtsPage = pathname?.startsWith("/doubts");

  return (
    <ChatWidgetProvider>
      <div className="min-h-screen flex flex-col">
        <DashboardHeader />
        <main className={isDoubtsPage ? "flex-1 w-full" : "mx-auto w-full max-w-6xl px-4 py-8 sm:px-6"}>
          {children}
        </main>
      </div>
      {!isDoubtsPage && <ChatLauncher />}
    </ChatWidgetProvider>
  );
}
