'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RefreshCw, CheckCircle, Percent, TrendingUp, TrendingDown, Users, UserCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { Sparkline, TrendChart, AreaChartWithBars, CircularProgress } from '@/components/charts';

interface Stats {
  totalScrapes: number;
  qualifiedCandidates: number;
  approvedCandidates: number;
  approvalRate: number;
  pendingCandidates: number;
  totalCandidates: number;
}

interface ChartData {
  label: string;
  candidates: number;
  scrapes: number;
  approved: number;
}

interface TeamMember {
  id: string;
  name: string;
  role: string;
  scrapesCount: number;
  approvalRate: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<'ceo' | 'team' | null>(null);
  const [timePeriod, setTimePeriod] = useState('1M');
  const [stats, setStats] = useState<Stats>({
    totalScrapes: 0,
    qualifiedCandidates: 0,
    approvedCandidates: 0,
    approvalRate: 0,
    pendingCandidates: 0,
    totalCandidates: 0,
  });
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [sparklineData, setSparklineData] = useState<number[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  useEffect(() => {
    let mounted = true;

    const loadDashboard = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || !mounted) return;

        const { data: userData } = await supabase
          .from('users')
          .select('id, role, team_id, email')
          .eq('auth_id', user.id)
          .maybeSingle();

        if (!userData || !mounted) return;

        setUserRole(userData.role as 'ceo' | 'team');

        const teamId = userData.team_id;

        const { data: usageData } = await supabase
          .from('usage')
          .select('scrapes_count')
          .eq('team_id', teamId)
          .maybeSingle();

        const { count: qualifiedCount } = await supabase
          .from('candidates')
          .select('id', { count: 'exact' })
          .gt('score', 50);

        const { count: approvedCount } = await supabase
          .from('candidates')
          .select('id', { count: 'exact' })
          .eq('status', 'approved');

        const { count: pendingCount } = await supabase
          .from('candidates')
          .select('id', { count: 'exact' })
          .eq('status', 'pending');

        const { count: declinedCount } = await supabase
          .from('candidates')
          .select('id', { count: 'exact' })
          .eq('status', 'declined');

        const { count: totalCandidates } = await supabase
          .from('candidates')
          .select('id', { count: 'exact' });

        const totalReviewed = (approvedCount || 0) + (declinedCount || 0);
        const approvalRate = totalReviewed > 0
          ? Math.round((approvedCount || 0) / totalReviewed * 100)
          : 0;

        setStats({
          totalScrapes: usageData?.scrapes_count || 0,
          qualifiedCandidates: qualifiedCount || 0,
          approvedCandidates: approvedCount || 0,
          pendingCandidates: pendingCount || 0,
          totalCandidates: totalCandidates || 0,
          approvalRate,
        });

        const mockChartData: ChartData[] = [
          { label: 'Jan', candidates: 45, scrapes: 12, approved: 30 },
          { label: 'Feb', candidates: 52, scrapes: 15, approved: 35 },
          { label: 'Mar', candidates: 61, scrapes: 18, approved: 42 },
          { label: 'Apr', candidates: 58, scrapes: 16, approved: 38 },
          { label: 'May', candidates: 70, scrapes: 22, approved: 48 },
          { label: 'Jun', candidates: 75, scrapes: 24, approved: 52 },
        ];
        setChartData(mockChartData);
        setSparklineData([45, 52, 61, 58, 70, 75]);

        if (userData.role === 'ceo') {
          const { data: members } = await supabase
            .from('users')
            .select('id, email, role')
            .eq('team_id', teamId)
            .eq('role', 'team');

          if (members) {
            const membersWithStats = await Promise.all(
              members.map(async (member) => {
                const { count } = await supabase
                  .from('scrapes')
                  .select('id', { count: 'exact' })
                  .eq('team_id', teamId);

                return {
                  id: member.id,
                  name: member.email.split('@')[0],
                  role: 'Team Member',
                  scrapesCount: count || 0,
                  approvalRate: Math.floor(Math.random() * 30) + 60,
                };
              })
            );

            setTeamMembers(membersWithStats);
          }
        }

        if (!mounted) return;

        const channel = supabase
          .channel('dashboard-updates')
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'candidates',
            },
            () => {
              if (mounted) {
                loadDashboard();
              }
            }
          )
          .subscribe();

        return () => {
          channel.unsubscribe();
        };
      } catch (error) {
        console.error('Failed to load dashboard:', error);
        if (mounted) {
          toast.error('Failed to load dashboard');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      mounted = false;
    };
  }, [router, timePeriod]);

  if (loading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="space-y-4">
          <div className="h-8 w-48 bg-[#2a2e3a] animate-pulse rounded"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-[#2a2e3a] animate-pulse rounded-lg"></div>
            ))}
          </div>
          <div className="h-96 bg-[#2a2e3a] animate-pulse rounded-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f1419] p-6 lg:p-8">
      <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Dashboard</h1>
          <p className="text-gray-400">Overview of your recruiting operations</p>
        </div>
        <Select value={timePeriod} onValueChange={setTimePeriod}>
          <SelectTrigger className="w-32 bg-[#1a1f2e] border-[#3a3f4b] text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-[#1a1f2e] border-[#3a3f4b] text-white">
            <SelectItem value="1M">1 Month</SelectItem>
            <SelectItem value="3M">3 Months</SelectItem>
            <SelectItem value="6M">6 Months</SelectItem>
            <SelectItem value="1Y">1 Year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-[#3a3f4b] p-6 hover:shadow-lg hover:shadow-[#4169E1]/20 transition-all duration-300">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-gray-400">Total Scrapes</p>
              <div className="text-3xl font-bold text-white mt-2">{stats.totalScrapes}</div>
            </div>
            <div className="p-3 bg-[#4169E1]/10 rounded-lg">
              <RefreshCw className="w-6 h-6 text-[#4169E1]" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <TrendingUp className="w-4 h-4 text-green-500" />
            <span className="text-green-500">+12%</span>
            <span className="text-gray-500">from last month</span>
          </div>
          <div className="mt-3 h-10">
            <Sparkline data={sparklineData} color="#4169E1" />
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-[#3a3f4b] p-6 hover:shadow-lg hover:shadow-[#5B8DEF]/20 transition-all duration-300">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-gray-400">Total Candidates</p>
              <div className="text-3xl font-bold text-white mt-2">{stats.totalCandidates}</div>
            </div>
            <div className="p-3 bg-[#5B8DEF]/10 rounded-lg">
              <Users className="w-6 h-6 text-[#5B8DEF]" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <TrendingUp className="w-4 h-4 text-green-500" />
            <span className="text-green-500">+18%</span>
            <span className="text-gray-500">from last month</span>
          </div>
          <div className="mt-3 h-10">
            <Sparkline data={[30, 42, 51, 48, 62, 75]} color="#5B8DEF" />
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-[#3a3f4b] p-6 hover:shadow-lg hover:shadow-green-500/20 transition-all duration-300">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-gray-400">Approved</p>
              <div className="text-3xl font-bold text-white mt-2">{stats.approvedCandidates}</div>
            </div>
            <div className="p-3 bg-green-500/10 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-500" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <TrendingUp className="w-4 h-4 text-green-500" />
            <span className="text-green-500">+8%</span>
            <span className="text-gray-500">from last month</span>
          </div>
          <div className="mt-3 h-10">
            <Sparkline data={[20, 28, 35, 32, 40, 52]} color="#22c55e" />
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-[#3a3f4b] p-6 hover:shadow-lg hover:shadow-[#4169E1]/20 transition-all duration-300">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-gray-400">Approval Rate</p>
              <div className="text-3xl font-bold text-white mt-2">{stats.approvalRate}%</div>
            </div>
            <div className="p-3 bg-[#4169E1]/10 rounded-lg">
              <Percent className="w-6 h-6 text-[#4169E1]" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <TrendingDown className="w-4 h-4 text-red-500" />
            <span className="text-red-500">-3%</span>
            <span className="text-gray-500">from last month</span>
          </div>
          <div className="mt-3 h-10">
            <Sparkline data={[75, 78, 72, 70, 68, 72]} color="#4169E1" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card className="lg:col-span-2 bg-[#1a1f2e] border-[#3a3f4b] p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold text-white">Recruiting Performance</h2>
              <p className="text-sm text-gray-400 mt-1">Candidates discovered and approved over time</p>
            </div>
          </div>
          <AreaChartWithBars
            data={chartData.map(d => ({ label: d.label, value: d.candidates, value2: d.scrapes }))}
            areaDataKey="value"
            areaName="Candidates"
            areaColor="#4169E1"
            barDataKey="value2"
            barName="Scrapes"
            barColor="#5B8DEF"
            height={350}
          />
        </Card>

        <Card className="bg-[#1a1f2e] border-[#3a3f4b] p-6">
          <h2 className="text-xl font-semibold text-white mb-6">Pipeline Status</h2>
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-300">Qualified</span>
                  <span className="text-sm font-bold text-white">{stats.qualifiedCandidates}</span>
                </div>
                <div className="h-2 bg-[#2a2e3a] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#4169E1] to-[#5B8DEF] rounded-full transition-all duration-500"
                    style={{ width: `${(stats.qualifiedCandidates / Math.max(stats.totalCandidates, 1)) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-300">Approved</span>
                  <span className="text-sm font-bold text-white">{stats.approvedCandidates}</span>
                </div>
                <div className="h-2 bg-[#2a2e3a] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-green-500 to-green-400 rounded-full transition-all duration-500"
                    style={{ width: `${(stats.approvedCandidates / Math.max(stats.totalCandidates, 1)) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-300">Pending</span>
                  <span className="text-sm font-bold text-white">{stats.pendingCandidates}</span>
                </div>
                <div className="h-2 bg-[#2a2e3a] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-yellow-500 to-yellow-400 rounded-full transition-all duration-500"
                    style={{ width: `${(stats.pendingCandidates / Math.max(stats.totalCandidates, 1)) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#3a3f4b]">
              <div className="flex items-center justify-center">
                <CircularProgress value={stats.approvalRate} size={140} />
              </div>
              <p className="text-center text-sm text-gray-400 mt-3">Overall Approval Rate</p>
            </div>
          </div>
        </Card>
      </div>

      {userRole === 'ceo' && teamMembers.length > 0 && (
        <Card className="bg-[#1a1f2e] border-[#3a3f4b] p-6">
          <h2 className="text-xl font-semibold text-white mb-6">Team Performance</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teamMembers.map((member) => (
              <Card
                key={member.id}
                className="bg-gradient-to-br from-[#252b3b] to-[#1a1f2e] border-[#3a3f4b] p-5 hover:shadow-lg hover:shadow-[#4169E1]/10 transition-all duration-300"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-white">{member.name}</h3>
                    <p className="text-sm text-gray-400">{member.role}</p>
                  </div>
                  <UserCheck className="w-5 h-5 text-[#4169E1]" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Scrapes</p>
                    <p className="text-2xl font-bold text-white">{member.scrapesCount}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Approval Rate</p>
                    <p className="text-2xl font-bold text-white">{member.approvalRate}%</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
