'use client';

import { useState, useEffect } from 'react';
import { Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';

export function DevViewSwitcher() {
  const [isDev, setIsDev] = useState(false);
  const [currentRole, setCurrentRole] = useState<'ceo' | 'team'>('ceo');
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const checkDevStatus = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: userData } = await supabase
          .from('users')
          .select('is_dev, role, id')
          .eq('auth_id', user.id)
          .maybeSingle();

        if (userData?.is_dev) {
          setIsDev(true);
          setCurrentRole(userData.role);
          setUserId(userData.id);
        }
      } catch (error) {
        console.error('Error checking dev status:', error);
      }
    };

    checkDevStatus();
  }, []);

  const switchView = async (newRole: 'ceo' | 'team') => {
    if (!userId) return;

    try {
      const { error } = await supabase
        .from('users')
        .update({ role: newRole })
        .eq('id', userId);

      if (error) throw error;

      setCurrentRole(newRole);
      toast.success(`Switched to ${newRole.toUpperCase()} view`, {
        position: 'top-center',
      });

      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (error) {
      console.error('Error switching view:', error);
      toast.error('Failed to switch view');
    }
  };

  if (!isDev) return null;

  return (
    <>
      <Button
        onClick={() => setShowSwitcher(!showSwitcher)}
        className="fixed bottom-6 right-6 bg-purple-600 hover:bg-purple-700 text-white rounded-full w-14 h-14 flex items-center justify-center shadow-lg z-50"
        title="Developer Tools"
      >
        <Settings className="w-6 h-6" />
      </Button>

      {showSwitcher && (
        <Card className="fixed bottom-24 right-6 bg-[#2C2D30] border-purple-600 p-4 shadow-xl z-50 w-64">
          <div className="mb-3">
            <div className="text-xs font-bold text-purple-400 uppercase mb-1">Developer Mode</div>
            <div className="text-sm text-[#E0E0E0]/70">Current: {currentRole.toUpperCase()}</div>
          </div>

          <div className="flex flex-col gap-2">
            <Button
              onClick={() => switchView('ceo')}
              disabled={currentRole === 'ceo'}
              className="w-full bg-[#2c12f3] hover:brightness-110 text-white disabled:opacity-50"
            >
              Switch to CEO View
            </Button>
            <Button
              onClick={() => switchView('team')}
              disabled={currentRole === 'team'}
              className="w-full bg-[#2c12f3] hover:brightness-110 text-white disabled:opacity-50"
            >
              Switch to Team View
            </Button>
          </div>

          <div className="mt-3 pt-3 border-t border-[#E0E0E0]/10">
            <div className="text-xs text-[#E0E0E0]/50 text-center">
              This button is only visible to developers
            </div>
          </div>
        </Card>
      )}
    </>
  );
}
