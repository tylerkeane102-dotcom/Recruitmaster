'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppSidebar } from '@/components/app-sidebar';
import { AppHeader } from '@/components/app-header';
import { TeamChatPanel } from '@/components/team-chat-panel';
import { DevViewSwitcher } from '@/components/dev-view-switcher';
import { supabase } from '@/lib/supabase/client';
import { UsageProvider } from '@/lib/usage-context';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    let mounted = true;

    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!mounted) return;

        if (!session) {
          router.replace('/login');
        } else {
          setAuthenticated(true);
          setLoading(false);
        }
      } catch (error) {
        if (!mounted) return;
        router.replace('/login');
        setLoading(false);
      }
    };

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      if (!session) {
        setAuthenticated(false);
        router.replace('/login');
      } else {
        setAuthenticated(true);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f1419]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#4169E1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <UsageProvider>
      <div className="flex h-screen overflow-hidden bg-[#0f1419]">
        <AppSidebar
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={setSidebarCollapsed}
        />
        <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-[70px]' : 'lg:ml-[240px]'}`}>
          <AppHeader />
          <main className="flex-1 overflow-y-auto pt-16">
            {children}
          </main>
        </div>
        <TeamChatPanel />
        <DevViewSwitcher />
      </div>
    </UsageProvider>
  );
}
