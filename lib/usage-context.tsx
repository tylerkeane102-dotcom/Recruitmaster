'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';

interface UsageData {
  clients_added: number;
  scrapes_count: number;
  isOverLimit: boolean;
  loading: boolean;
}

interface UsageContextType extends UsageData {
  refreshUsage: () => Promise<void>;
}

const UsageContext = createContext<UsageContextType | undefined>(undefined);

const SCRAPE_LIMIT = 18;

export function UsageProvider({ children }: { children: ReactNode }) {
  const [usageData, setUsageData] = useState<UsageData>({
    clients_added: 0,
    scrapes_count: 0,
    isOverLimit: false,
    loading: true,
  });
  const [toastId, setToastId] = useState<string | number | undefined>(undefined);

  const fetchUsage = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: userData } = await supabase
        .from('users')
        .select('team_id')
        .eq('auth_id', user.id)
        .maybeSingle();

      if (!userData?.team_id) return;

      const currentMonth = new Date();
      currentMonth.setDate(1);
      currentMonth.setHours(0, 0, 0, 0);

      const { data, error } = await supabase
        .from('usage')
        .select('clients_added, scrapes_count')
        .eq('team_id', userData.team_id)
        .eq('month', currentMonth.toISOString().split('T')[0])
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      const clients = data?.clients_added || 0;
      const scrapes = data?.scrapes_count || 0;
      const isOver = scrapes > SCRAPE_LIMIT;

      setUsageData({
        clients_added: clients,
        scrapes_count: scrapes,
        isOverLimit: isOver,
        loading: false,
      });

      if (isOver && !toastId) {
        const id = toast.error(
          'Usage limit reached—upgrade soon',
          {
            position: 'top-center',
            duration: Infinity,
            action: {
              label: 'Upgrade',
              onClick: () => {
                window.location.href = '/upgrade';
              },
            },
            onDismiss: () => setToastId(undefined),
          }
        );
        setToastId(id);
      } else if (!isOver && toastId) {
        toast.dismiss(toastId);
        setToastId(undefined);
      }
    } catch (error) {
      console.error('Failed to fetch usage:', error);
      setUsageData((prev) => ({ ...prev, loading: false }));
    }
  };

  useEffect(() => {
    fetchUsage();

    const channel = supabase
      .channel('usage-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'usage',
        },
        () => {
          fetchUsage();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'scrapes',
        },
        () => {
          fetchUsage();
        }
      )
      .subscribe();

    return () => {
      if (toastId) {
        toast.dismiss(toastId);
      }
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <UsageContext.Provider
      value={{
        ...usageData,
        refreshUsage: fetchUsage,
      }}
    >
      {children}
    </UsageContext.Provider>
  );
}

export function useUsage() {
  const context = useContext(UsageContext);
  if (context === undefined) {
    throw new Error('useUsage must be used within a UsageProvider');
  }
  return context;
}
