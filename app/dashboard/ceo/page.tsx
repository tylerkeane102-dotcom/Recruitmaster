'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase/client';
import { Users, Briefcase, Target, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

export default function CEODashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    teamMembers: 0,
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

        if (userData?.role !== 'ceo') {
          router.push('/dashboard/team');
          return;
        }

        const teamId = userData.team_id;

        const [teamMembers, clients, scrapes, candidates] = await Promise.all([
          supabase.from('users').select('id', { count: 'exact' }).eq('team_id', teamId),
          supabase.from('clients').select('id', { count: 'exact' }).eq('team_id', teamId),
          supabase.from('scrapes').select('id', { count: 'exact' }).eq('team_id', teamId).in('status', ['pending', 'running']),
          supabase.from('candidates').select('id', { count: 'exact' }).eq('status', 'pending'),
        ]);

        setStats({
          teamMembers: teamMembers.count || 0,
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
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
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
        <h1 className="text-3xl font-bold mb-2">CEO Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back! Here's an overview of your recruiting operations.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card className="border-border hover:border-navy transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Team Members</CardTitle>
            <Users className="h-4 w-4 text-navy" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.teamMembers}</div>
            <p className="text-xs text-muted-foreground">
              Active team members
            </p>
          </CardContent>
        </Card>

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
              View Candidates
            </Button>
            <Button
              className="w-full justify-start"
              variant="outline"
              onClick={() => router.push('/onboarding/add-team')}
            >
              <Users className="w-4 h-4 mr-2" />
              Add Team Members
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader>
            <CardTitle>Getting Started</CardTitle>
            <CardDescription>Tips to maximize your recruiting efficiency</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-navy/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-navy">1</span>
              </div>
              <div>
                <p className="text-sm font-medium">Add your first client</p>
                <p className="text-xs text-muted-foreground">Create a client profile to start recruiting</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-navy/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-navy">2</span>
              </div>
              <div>
                <p className="text-sm font-medium">Define roles</p>
                <p className="text-xs text-muted-foreground">Specify the positions you're recruiting for</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-navy/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-navy">3</span>
              </div>
              <div>
                <p className="text-sm font-medium">Start scraping</p>
                <p className="text-xs text-muted-foreground">Let AI find the perfect candidates</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
