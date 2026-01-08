'use client';

import { useState, useEffect } from 'react';
import { Plus, RefreshCw, Loader2, Check, X, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { getTeamId } from '@/lib/supabase/auth';
import { useUsage } from '@/lib/usage-context';

interface Role {
  id: string;
  title: string;
  description: string;
  pay: number;
  type: string;
}

interface Client {
  id: string;
  name: string;
  website?: string;
  roles: Role[];
}

interface Scrape {
  id: string;
  client_id: string;
  role_id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  results_count: number;
  created_at: string;
  clients: { name: string };
}

interface Candidate {
  id: string;
  profile_data: any;
  score: number;
  status: 'pending' | 'approved' | 'declined';
}

export default function ScrapesPage() {
  const { isOverLimit, scrapes_count } = useUsage();
  const [scrapes, setScrapes] = useState<Scrape[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [reScrapeData, setReScrapeData] = useState<Scrape | null>(null);
  const [selectedClient, setSelectedClient] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [extraClarification, setExtraClarification] = useState('');
  const [isScrapingRunning, setIsScrapingRunning] = useState(false);
  const [scrapeProgress, setScrapeProgress] = useState(0);
  const [scrapeStatus, setScrapeStatus] = useState('');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [showCandidatePanel, setShowCandidatePanel] = useState(false);
  const [expandedCandidates, setExpandedCandidates] = useState<Set<string>>(new Set());

  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || !mounted) return;

        const teamId = await getTeamId(user.id);
        if (!teamId || !mounted) return;

        const [scrapesRes, clientsRes] = await Promise.all([
          supabase
            .from('scrapes')
            .select('*, clients(name)')
            .eq('team_id', teamId)
            .order('created_at', { ascending: false }),
          supabase
            .from('clients')
            .select('*')
            .eq('team_id', teamId)
            .order('name', { ascending: true }),
        ]);

        if (scrapesRes.error) throw scrapesRes.error;
        if (clientsRes.error) throw clientsRes.error;

        if (mounted) {
          setScrapes(scrapesRes.data || []);
          setClients(clientsRes.data || []);
        }
      } catch (error) {
        console.error('Failed to load data:', error);
        if (mounted) toast.error('Failed to load data');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadData();

    const channel = supabase
      .channel('scrapes-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'scrapes',
        },
        () => {
          if (mounted) loadData();
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'failed':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'running':
        return 'bg-[#4169E1]/10 text-[#4169E1] border-[#4169E1]/20';
      default:
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
    }
  };

  const getRoleById = (clientId: string, roleId: string) => {
    const client = clients.find(c => c.id === clientId);
    if (!client) return null;
    return client.roles?.find((r: Role) => r.id === roleId);
  };

  const handleStartScrape = async () => {
    if (!selectedClient || !selectedRole) {
      toast.error('Please select a client and role');
      return;
    }

    if (isOverLimit) {
      toast.error('Usage limit reached—upgrade soon', {
        position: 'top-center',
        action: {
          label: 'Upgrade',
          onClick: () => {
            window.location.href = '/upgrade';
          },
        },
      });
      return;
    }

    setIsScrapingRunning(true);
    setScrapeProgress(0);
    setScrapeStatus('Initializing...');
    setShowCandidatePanel(true);
    setCandidates([]);

    let scrapeId: string | null = null;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('No session');

      const teamId = await getTeamId(user.id);
      if (!teamId) throw new Error('Team not found');

      const client = clients.find(c => c.id === selectedClient);
      const role = getRoleById(selectedClient, selectedRole);

      if (!client || !role) throw new Error('Client or role not found');

      const { data: scrapeData, error: scrapeError } = await supabase
        .from('scrapes')
        .insert({
          team_id: teamId,
          client_id: selectedClient,
          role_id: selectedRole,
          status: 'running',
        })
        .select()
        .single();

      if (scrapeError) throw scrapeError;
      scrapeId = scrapeData.id;

      setScrapeStatus('Generating search terms...');

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      const termsResponse = await fetch(
        `${supabaseUrl}/functions/v1/generate-search-terms`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            roleTitle: role.title,
            roleDescription: role.description,
            rolePay: role.pay,
            roleType: role.type,
            clientName: client.name,
            clientWebsite: client.website || '',
            extraClarification: extraClarification || '',
          }),
        }
      );

      if (!termsResponse.ok) {
        const error = await termsResponse.json();
        throw new Error(error.error || 'Failed to generate search terms');
      }

      const { terms } = await termsResponse.json();

      setScrapeStatus('Starting LinkedIn scrape...');

      const scrapeResponse = await fetch(
        `${supabaseUrl}/functions/v1/start-linkedin-scrape`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ terms }),
        }
      );

      if (!scrapeResponse.ok) {
        const error = await scrapeResponse.json();
        throw new Error(error.error || 'Failed to start scrape');
      }

      const { runId } = await scrapeResponse.json();

      setScrapeStatus('Scraping 0/200...');

      let pollCount = 0;
      const maxPolls = 120;
      let finalResults: any[] = [];

      const pollStatus = async (): Promise<boolean> => {
        pollCount++;

        if (pollCount > maxPolls) {
          throw new Error('Scrape timeout - took too long');
        }

        const statusResponse = await fetch(
          `${supabaseUrl}/functions/v1/poll-scrape-status?runId=${runId}`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${session.access_token}`,
            },
          }
        );

        if (!statusResponse.ok) {
          const error = await statusResponse.json();
          throw new Error(error.error || 'Failed to check status');
        }

        const statusData = await statusResponse.json();
        const { status, itemCount, results } = statusData;

        setScrapeProgress(Math.min(itemCount, 200));
        setScrapeStatus(`Scraping ${Math.min(itemCount, 200)}/200...`);

        if (status === 'SUCCEEDED') {
          finalResults = results || [];
          return true;
        } else if (status === 'FAILED') {
          throw new Error('LinkedIn scrape failed');
        }

        return false;
      };

      while (true) {
        const isDone = await pollStatus();
        if (isDone) break;
        await new Promise(resolve => setTimeout(resolve, 5000));
      }

      setScrapeStatus('Fetching declined candidates...');

      const { data: declinedCandidates } = await supabase
        .from('candidates')
        .select('profile_data')
        .eq('scrape_id', scrapeId)
        .eq('status', 'declined');

      const declinedNames = new Set(
        (declinedCandidates || []).map(c =>
          (c.profile_data as any)?.name?.toLowerCase().trim()
        ).filter(Boolean)
      );

      const filteredResults = finalResults.filter((result: any) => {
        const name = (result.name || result.fullName || '').toLowerCase().trim();
        return name && !declinedNames.has(name);
      });

      if (filteredResults.length === 0) {
        throw new Error('All candidates were previously declined');
      }

      setScrapeStatus('Scoring candidates...');

      const BATCH_SIZE = 10;
      const batches: any[][] = [];
      for (let i = 0; i < filteredResults.length; i += BATCH_SIZE) {
        batches.push(filteredResults.slice(i, i + BATCH_SIZE));
      }

      const allScoredCandidates: Candidate[] = [];
      let batchIndex = 0;

      for (const batch of batches) {
        batchIndex++;
        setScrapeStatus(`Scoring batch ${batchIndex}/${batches.length}...`);

        try {
          const scoreResponse = await fetch(
            `${supabaseUrl}/functions/v1/score-candidates`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${session.access_token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                profiles: batch,
                roleTitle: role.title,
                roleDescription: role.description,
                rolePay: role.pay,
                roleType: role.type,
                clientName: client.name,
                clientWebsite: client.website || '',
                extraClarification: extraClarification || '',
              }),
            }
          );

          if (!scoreResponse.ok) {
            const error = await scoreResponse.json();
            throw new Error(error.error || `Failed to score batch ${batchIndex}`);
          }

          const { results } = await scoreResponse.json();

          const candidatesFromBatch: Candidate[] = results.map((result: any) => {
            let status: 'pending' | 'approved' | 'declined' = 'pending';
            if (result.score >= 80) {
              status = 'approved';
            } else if (result.score < 50) {
              status = 'declined';
            }

            return {
              id: `candidate-${Date.now()}-${Math.random()}`,
              profile_data: {
                name: result.name,
                years_exp: result.years_exp,
                title: result.profile_data?.title || 'N/A',
                company: result.profile_data?.company || 'N/A',
                reason: result.reason,
                linkedin_url: result.profile_data?.linkedin_url || '',
                email: result.profile_data?.email || '',
                experience: result.profile_data?.experience || [],
                companies: result.profile_data?.companies || [],
              },
              score: result.score,
              status,
            };
          });

          allScoredCandidates.push(...candidatesFromBatch);

          setCandidates([...allScoredCandidates]);

        } catch (batchError: any) {
          console.error(`Batch ${batchIndex} failed:`, batchError);
          toast.error(`Batch ${batchIndex} failed: ${batchError.message}`, {
            action: {
              label: 'Retry',
              onClick: () => handleStartScrape(),
            },
          });
          throw batchError;
        }
      }

      setScrapeStatus('Saving results...');

      const visibleCandidates = allScoredCandidates.filter(c => c.score >= 50);

      const candidatesToSave = visibleCandidates.map(c => ({
        scrape_id: scrapeId,
        profile_data: c.profile_data,
        score: c.score,
        status: c.status,
      }));

      if (candidatesToSave.length > 0) {
        const { error: candidatesError } = await supabase
          .from('candidates')
          .insert(candidatesToSave);

        if (candidatesError) {
          console.error('Failed to save candidates:', candidatesError);
        }
      }

      const resultsForStorage = allScoredCandidates.map(c => ({
        name: c.profile_data.name,
        years_exp: c.profile_data.years_exp,
        score: c.score,
        reason: c.profile_data.reason,
        profile_data: c.profile_data,
      }));

      const { error: updateError } = await supabase
        .from('scrapes')
        .update({
          status: 'completed',
          results_count: visibleCandidates.length,
          results: resultsForStorage,
          completed_at: new Date().toISOString(),
        })
        .eq('id', scrapeId);

      if (updateError) throw updateError;

      setCandidates(visibleCandidates);

      const approvedCount = visibleCandidates.filter(c => c.status === 'approved').length;

      console.log(`Scrape done for ${role.title}—${approvedCount} qualified`);

      const channel = supabase.channel('dashboard-updates');
      await channel.send({
        type: 'broadcast',
        event: 'candidates_updated',
        payload: { scrape_id: scrapeId, team_id: teamId, timestamp: new Date().toISOString() }
      });

      toast.success(`Scrape completed - found ${visibleCandidates.length} qualified candidates`);
      setShowModal(false);
      setSelectedClient('');
      setSelectedRole('');
      setExtraClarification('');
    } catch (error: any) {
      console.error('Scrape failed:', error);

      if (scrapeId) {
        await supabase
          .from('scrapes')
          .update({
            status: 'failed',
            completed_at: new Date().toISOString(),
          })
          .eq('id', scrapeId);
      }

      toast.error(error.message || 'Scrape failed', {
        action: {
          label: 'Retry',
          onClick: () => handleStartScrape(),
        },
      });
    } finally {
      setIsScrapingRunning(false);
      setScrapeStatus('');
    }
  };

  const handleReScrape = (scrape: Scrape) => {
    setReScrapeData(scrape);
    setSelectedClient(scrape.client_id);
    setSelectedRole(scrape.role_id);
    setShowModal(true);
  };

  const handleCandidateAction = async (candidateId: string, action: 'approved' | 'declined') => {
    const candidate = candidates.find(c => c.id === candidateId);
    if (!candidate) return;

    try {
      const { data: existingCandidate } = await supabase
        .from('candidates')
        .select('id')
        .eq('profile_data->name', candidate.profile_data.name)
        .maybeSingle();

      if (existingCandidate) {
        await supabase
          .from('candidates')
          .update({ status: action })
          .eq('id', existingCandidate.id);

        const channel = supabase.channel('dashboard-updates');
        await channel.send({
          type: 'broadcast',
          event: 'candidates_updated',
          payload: { candidate_id: existingCandidate.id, action, timestamp: new Date().toISOString() }
        });
      }

      if (action === 'declined') {
        setCandidates(prev => prev.filter(c => c.id !== candidateId));
        toast.success('Candidate declined and removed');
      } else {
        setCandidates(prev =>
          prev.map(c =>
            c.id === candidateId ? { ...c, status: action } : c
          )
        );
        toast.success('Candidate approved');
      }
    } catch (error) {
      console.error('Failed to update candidate:', error);
      toast.error('Failed to update candidate');
    }
  };

  const toggleCandidateExpand = (candidateId: string) => {
    const newExpanded = new Set(expandedCandidates);
    if (newExpanded.has(candidateId)) {
      newExpanded.delete(candidateId);
    } else {
      newExpanded.add(candidateId);
    }
    setExpandedCandidates(newExpanded);
  };

  const getScoreBadgeColor = (score: number) => {
    if (score >= 80) return 'bg-green-500/10 text-green-500 border-green-500/20';
    if (score >= 50) return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
    return 'bg-red-500/10 text-red-500 border-red-500/20';
  };

  const getCandidateCardClass = (score: number, status: string) => {
    if (status === 'approved' || score >= 80) {
      return 'bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-green-500/50 shadow-lg shadow-green-500/10';
    }
    if (score >= 50) {
      return 'bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-yellow-500/30';
    }
    return 'bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-[#3a3f4b] opacity-60';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f1419] p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="space-y-2 mb-8">
            <div className="h-8 w-48 bg-[#2a2e3a] animate-pulse rounded"></div>
            <div className="h-4 w-96 bg-[#2a2e3a] animate-pulse rounded"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-[#2a2e3a] animate-pulse rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f1419] p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2 text-white">Scrapes</h1>
            <p className="text-gray-400">
              Monitor and manage your candidate searches
              {!isOverLimit && <span className="ml-2 text-xs">({scrapes_count}/18 this month)</span>}
            </p>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  onClick={() => {
                    if (isOverLimit) {
                      window.location.href = '/upgrade';
                      return;
                    }
                    setReScrapeData(null);
                    setSelectedClient('');
                    setSelectedRole('');
                    setExtraClarification('');
                    setShowModal(true);
                  }}
                  disabled={isOverLimit}
                  className="bg-gradient-to-r from-[#4169E1] to-[#5B8DEF] hover:from-[#3557c7] hover:to-[#4a7cd5] text-white shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Start Scrape
                </Button>
              </TooltipTrigger>
              {isOverLimit && (
                <TooltipContent>
                  <p>Limit reached</p>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {scrapes.map((scrape) => {
            const role = getRoleById(scrape.client_id, scrape.role_id);
            return (
              <Card
                key={scrape.id}
                onClick={() => handleReScrape(scrape)}
                className="bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-[#3a3f4b] rounded-lg p-6 transition-all duration-300 hover:shadow-lg hover:shadow-[#4169E1]/20 hover:scale-105 cursor-pointer"
                style={{ minWidth: '300px' }}
              >
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-bold text-white">{scrape.clients.name}</h3>
                  <Badge className={getStatusBadge(scrape.status)}>
                    {scrape.status}
                  </Badge>
                </div>
                <p className="text-sm text-gray-400 mb-2">{role?.title || 'Unknown Role'}</p>
                <p className="text-xs text-gray-500 mb-4">
                  {new Date(scrape.created_at).toLocaleDateString()} at{' '}
                  {new Date(scrape.created_at).toLocaleTimeString()}
                </p>
                <div className="flex items-center gap-2">
                  <div className="text-2xl font-bold text-[#4169E1]">{scrape.results_count}</div>
                  <div className="text-sm text-gray-400">candidates</div>
                </div>
              </Card>
            );
          })}
        </div>

        {scrapes.length === 0 && (
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-[#3a3f4b]">
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-16 h-16 bg-[#4169E1]/10 rounded-full flex items-center justify-center mb-4">
                <RefreshCw className="w-8 h-8 text-[#4169E1]" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-white">No scrapes yet</h3>
              <p className="text-gray-400 text-center mb-6 max-w-md">
                Start your first scrape to find qualified candidates for your open roles
              </p>
              <Button
                onClick={() => {
                  setReScrapeData(null);
                  setSelectedClient('');
                  setSelectedRole('');
                  setExtraClarification('');
                  setShowModal(true);
                }}
                className="bg-gradient-to-r from-[#4169E1] to-[#5B8DEF] hover:from-[#3557c7] hover:to-[#4a7cd5] text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Start First Scrape
              </Button>
            </div>
          </Card>
        )}
      </div>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-[#3a3f4b] text-white max-w-4xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-white">
              {reScrapeData ? 'Re-run Scrape' : 'Start New Scrape'}
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-6 h-[calc(90vh-8rem)]">
            <div className="space-y-6 overflow-y-auto pr-4">
              <div className="space-y-2">
                <Label className="text-white">Client *</Label>
                <Select value={selectedClient} onValueChange={setSelectedClient}>
                  <SelectTrigger className="bg-[#2a2e3a] border-[#3a3f4b] focus:border-[#4169E1] text-white">
                    <SelectValue placeholder="Select a client" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#2a2e3a] border-[#3a3f4b] text-white">
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedClient && (
                <div className="space-y-2">
                  <Label className="text-white">Role *</Label>
                  <Select value={selectedRole} onValueChange={setSelectedRole}>
                    <SelectTrigger className="bg-[#2a2e3a] border-[#3a3f4b] focus:border-[#4169E1] text-white">
                      <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#2a2e3a] border-[#3a3f4b] text-white">
                      {clients
                        .find((c) => c.id === selectedClient)
                        ?.roles?.map((role: Role) => (
                          <SelectItem key={role.id} value={role.id}>
                            {role.title}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {selectedRole && (
                <>
                  <div className="space-y-2">
                    <Label className="text-white">Extra Clarification (Optional)</Label>
                    <Textarea
                      value={extraClarification}
                      onChange={(e) => setExtraClarification(e.target.value)}
                      placeholder="Add details for better fits, e.g., 'prefer remote'"
                      className="bg-[#2a2e3a] border-[#3a3f4b] focus:border-[#4169E1] text-white placeholder:text-gray-400 min-h-[100px] resize-y"
                    />
                  </div>

                  <Button
                    onClick={handleStartScrape}
                    disabled={isScrapingRunning || isOverLimit}
                    className="w-full bg-gradient-to-r from-[#4169E1] to-[#5B8DEF] hover:from-[#3557c7] hover:to-[#4a7cd5] text-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isScrapingRunning ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Scraping...
                      </>
                    ) : isOverLimit ? (
                      'Usage Limit Reached'
                    ) : (
                      'Start'
                    )}
                  </Button>
                </>
              )}

              {isScrapingRunning && (
                <div className="text-center space-y-3">
                  <Loader2 className="w-12 h-12 animate-spin text-[#4169E1] mx-auto" />
                  <p className="text-lg font-medium text-white">{scrapeStatus || 'Processing...'}</p>
                  {scrapeProgress > 0 && (
                    <p className="text-2xl font-bold text-[#4169E1]">
                      {scrapeProgress}/200 profiles
                    </p>
                  )}
                </div>
              )}
            </div>

            <div
              className={`transition-all duration-300 ${
                showCandidatePanel ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-8'
              }`}
            >
              {showCandidatePanel && (
                <div className="h-full bg-[#2a2e3a] rounded-lg p-4 overflow-y-auto border border-[#3a3f4b]">
                  <h3 className="text-lg font-bold mb-4 sticky top-0 bg-[#2a2e3a] pb-2 text-white">
                    Candidates ({candidates.length})
                  </h3>
                  <div className="space-y-3">
                    {candidates.map((candidate) => (
                      <Card
                        key={candidate.id}
                        className={`${getCandidateCardClass(candidate.score, candidate.status)} p-3 transition-all duration-300`}
                      >
                        <div className="space-y-2">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                {candidate.status === 'approved' && (
                                  <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
                                    <Check className="w-3 h-3 text-white" />
                                  </div>
                                )}
                                <p className="font-bold text-sm text-white">{candidate.profile_data.name}</p>
                                <Badge variant="outline" className={getScoreBadgeColor(candidate.score)}>
                                  {candidate.score}
                                </Badge>
                                {candidate.score >= 80 && candidate.status === 'pending' && (
                                  <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20 text-[10px]">
                                    Suggested
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-gray-400">
                                {candidate.profile_data.years_exp}+ yrs exp
                              </p>
                            </div>
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleCandidateAction(candidate.id, 'declined')}
                                disabled={candidate.status === 'approved'}
                                className="p-1 rounded hover:bg-red-500/20 text-red-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-300"
                                title="Decline candidate"
                              >
                                <X className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleCandidateAction(candidate.id, 'approved')}
                                disabled={candidate.status === 'approved'}
                                className={`p-1 rounded transition-colors duration-300 ${
                                  candidate.status === 'approved'
                                    ? 'bg-green-500 text-white'
                                    : 'hover:bg-green-500/20 text-green-500'
                                }`}
                                title={candidate.status === 'approved' ? 'Approved' : 'Approve candidate'}
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <button
                            onClick={() => toggleCandidateExpand(candidate.id)}
                            className="w-full flex justify-between items-center text-xs text-gray-400 hover:text-[#4169E1] transition-colors duration-300"
                          >
                            <span>View details</span>
                            {expandedCandidates.has(candidate.id) ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>

                          {expandedCandidates.has(candidate.id) && (
                            <div className="text-xs text-gray-400 space-y-1 animate-in fade-in slide-in-from-top-2 duration-300">
                              <p>
                                <strong className="text-white">Title:</strong> {candidate.profile_data.title}
                              </p>
                              <p>
                                <strong className="text-white">Company:</strong> {candidate.profile_data.company}
                              </p>
                              <p>
                                <strong className="text-white">Reason:</strong> {candidate.profile_data.reason}
                              </p>
                            </div>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
