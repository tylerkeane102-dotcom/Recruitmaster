'use client';

import { useEffect, useState } from 'react';
import { UserCheck, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase/client';
import { getTeamId, getCurrentUser } from '@/lib/supabase/auth';
import { toast } from 'sonner';
import type { Database } from '@/lib/supabase/types';

type Candidate = Database['public']['Tables']['candidates']['Row'];

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'declined'>('pending');

  const loadCandidates = async () => {
    try {
      const user = await getCurrentUser();
      if (!user) return;

      const teamId = await getTeamId(user.id);
      if (!teamId) return;

      const { data: scrapes } = await supabase
        .from('scrapes')
        .select('id')
        .eq('team_id', teamId);

      if (!scrapes || scrapes.length === 0) {
        setCandidates([]);
        setLoading(false);
        return;
      }

      const scrapeIds = scrapes.map((s: any) => s.id);
      let query = supabase
        .from('candidates')
        .select('*')
        .in('scrape_id', scrapeIds)
        .order('created_at', { ascending: false });

      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setCandidates(data || []);
    } catch (error) {
      console.error('Failed to load candidates:', error);
      toast.error('Failed to load candidates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCandidates();
  }, [filter]);

  const handleUpdateStatus = async (candidateId: string, status: 'approved' | 'declined') => {
    try {
      // @ts-ignore
      const { error } = await supabase
        .from('candidates')
        .update({ status })
        .eq('id', candidateId);

      if (error) throw error;

      toast.success(`Candidate ${status}`);
      loadCandidates();
    } catch (error) {
      console.error('Failed to update candidate:', error);
      toast.error('Failed to update candidate');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'declined':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'pending':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      default:
        return '';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f1419] p-6 lg:p-8">
        <div className="space-y-2 mb-8">
          <div className="h-8 w-48 bg-[#2a2e3a] animate-pulse rounded"></div>
          <div className="h-4 w-96 bg-[#2a2e3a] animate-pulse rounded"></div>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 bg-[#2a2e3a] animate-pulse rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f1419] p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 text-white">Candidates</h1>
        <p className="text-gray-400">
          Review and manage discovered candidates
        </p>
      </div>

      <Tabs value={filter} onValueChange={(value: any) => setFilter(value)} className="mb-6">
        <TabsList className="bg-[#1a1f2e] border-[#3a3f4b]">
          <TabsTrigger value="pending" className="data-[state=active]:bg-[#4169E1] data-[state=active]:text-white">Pending</TabsTrigger>
          <TabsTrigger value="approved" className="data-[state=active]:bg-[#4169E1] data-[state=active]:text-white">Approved</TabsTrigger>
          <TabsTrigger value="declined" className="data-[state=active]:bg-[#4169E1] data-[state=active]:text-white">Declined</TabsTrigger>
          <TabsTrigger value="all" className="data-[state=active]:bg-[#4169E1] data-[state=active]:text-white">All</TabsTrigger>
        </TabsList>
      </Tabs>

      {candidates.length === 0 ? (
        <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-[#3a3f4b]">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 bg-[#4169E1]/10 rounded-full flex items-center justify-center mb-4">
              <UserCheck className="w-8 h-8 text-[#4169E1]" />
            </div>
            <h3 className="text-xl font-semibold mb-2 text-white">No candidates yet</h3>
            <p className="text-gray-400 text-center mb-6 max-w-md">
              Start a scrape for one of your client roles to discover candidates.
            </p>
            <Button
              className="bg-gradient-to-r from-[#4169E1] to-[#5B8DEF] hover:from-[#3557c7] hover:to-[#4a7cd5] text-white"
              onClick={() => window.location.href = '/clients'}
            >
              Go to Clients
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {candidates.map((candidate) => {
            const profile = candidate.profile_data as any;
            return (
              <Card key={candidate.id} className="bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-[#3a3f4b] hover:shadow-lg hover:shadow-[#4169E1]/10 transition-all duration-300">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <CardTitle className="text-white">{profile.name || 'Unknown Candidate'}</CardTitle>
                        <Badge variant="outline" className={getStatusColor(candidate.status)}>
                          {candidate.status}
                        </Badge>
                        <Badge variant="outline" className="bg-[#4169E1]/10 text-[#4169E1] border-[#4169E1]/20">
                          Score: {candidate.score}%
                        </Badge>
                      </div>
                      {profile.email && (
                        <p className="text-sm text-gray-400">{profile.email}</p>
                      )}
                      {profile.location && (
                        <p className="text-sm text-gray-400">{profile.location}</p>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {profile.experience && (
                      <div>
                        <h4 className="text-sm font-semibold mb-1 text-white">Experience</h4>
                        <p className="text-sm text-gray-400">{profile.experience}</p>
                      </div>
                    )}
                    {profile.skills && Array.isArray(profile.skills) && profile.skills.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold mb-1 text-white">Skills</h4>
                        <div className="flex flex-wrap gap-2">
                          {profile.skills.map((skill: string, idx: number) => (
                            <Badge key={idx} className="bg-[#2a2e3a] text-gray-300 border-[#3a3f4b]">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {candidate.status === 'pending' && (
                      <div className="flex gap-2 pt-2">
                        <Button
                          variant="outline"
                          className="flex-1 border-green-500/30 text-green-500 hover:bg-green-500/10 hover:border-green-500/50 transition-all duration-300"
                          onClick={() => handleUpdateStatus(candidate.id, 'approved')}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          className="flex-1 border-red-500/30 text-red-500 hover:bg-red-500/10 hover:border-red-500/50 transition-all duration-300"
                          onClick={() => handleUpdateStatus(candidate.id, 'declined')}
                        >
                          Decline
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
