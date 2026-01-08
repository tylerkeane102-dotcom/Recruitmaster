'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase/client';
import { Briefcase, Target, TrendingUp, Users } from 'lucide-react';
import { toast } from 'sonner';

export default function TeamDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    clients: 0,
    activeScrapes: 0,
    candidates: 0,
  });

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          router.push('/login');
          return;
        }

        const { data: userData } = await supabase
          .from('users')
          .select('role, team_id')
          .eq('auth_id', user.id)
          .maybeSingle();

        if (userData?.role !== 'team') {
          router.push('/dashboard/ceo');
          return;
        }

        const teamId = userData.team_id;

        const [clients, scrapes, candidates] = await Promise.all([
          supabase.from('clients').select('id', { count: 'exact' }).eq('team_id', teamId),
          supabase.from('scrapes').select('id', { count: 'exact' }).eq('team_id', teamId).in('status', ['pending', 'running']),
          supabase.from('candidates').select('id', { count: 'exact' }).eq('status', 'pending'),
        ]);

        setStats({
          clients: clients.count || 0,
          activeScrapes: scrapes.count || 0,
          candidates: candidates.count || 0,
        });
      } catch (error) {
        console.error('Failed to load dashboard:', error);
        toast.error('Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [router]);

  if (loading) {
    return (
      <div className="p-8">
        <div className="space-y-4">
          <div className="h-8 w-48 bg-card animate-pulse rounded"></div>
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-card animate-pulse rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Team Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back! Here's an overview of your tasks.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <Card className="border-border hover:border-navy transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Clients</CardTitle>
            <Briefcase className="h-4 w-4 text-navy" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.clients}</div>
            <p className="text-xs text-muted-foreground">
              Total clients
            </p>
          </CardContent>
        </Card>

        <Card className="border-border hover:border-navy transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Scrapes</CardTitle>
            <TrendingUp className="h-4 w-4 text-navy" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeScrapes}</div>
            <p className="text-xs text-muted-foreground">
              Running or pending
            </p>
          </CardContent>
        </Card>

        <Card className="border-border hover:border-navy transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Candidates</CardTitle>
            <Target className="h-4 w-4 text-navy" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.candidates}</div>
            <p className="text-xs text-muted-foreground">
              Awaiting review
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks to get started</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              className="w-full justify-start bg-navy hover:bg-navy/90"
              onClick={() => router.push('/clients')}
            >
              <Briefcase className="w-4 h-4 mr-2" />
              Manage Clients
            </Button>
            <Button
              className="w-full justify-start"
              variant="outline"
              onClick={() => router.push('/candidates')}
            >
              <Target className="w-4 h-4 mr-2" />
              Review Candidates
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader>
            <CardTitle>Your Workflow</CardTitle>
            <CardDescription>Steps to find the best candidates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-navy/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-navy">1</span>
              </div>
              <div>
                <p className="text-sm font-medium">Review client requirements</p>
                <p className="text-xs text-muted-foreground">Check active clients and their needs</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-navy/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-navy">2</span>
              </div>
              <div>
                <p className="text-sm font-medium">Monitor scrapes</p>
                <p className="text-xs text-muted-foreground">Track progress of candidate searches</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-navy/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-navy">3</span>
              </div>
              <div>
                <p className="text-sm font-medium">Review candidates</p>
                <p className="text-xs text-muted-foreground">Approve or decline candidate matches</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
