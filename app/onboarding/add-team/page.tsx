'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Target, Plus, Copy, Check, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';

interface TeamMember {
  name: string;
  role: string;
  email: string;
  tempPassword: string;
}

export default function AddTeamPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamDomain, setTeamDomain] = useState('');
  const [teamCreated, setTeamCreated] = useState(false);
  const [teamId, setTeamId] = useState('');
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [memberForm, setMemberForm] = useState({
    name: '',
    role: '',
  });

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
      }
    };
    checkAuth();
  }, [router]);

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!teamName || !teamDomain) {
      toast.error('Please fill in all fields');
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: userData } = await supabase
        .from('users')
        .select('id')
        .eq('auth_id', user.id)
        .single();

      if (!userData) throw new Error('User not found');

      const { data: team, error: teamError } = await supabase
        .from('teams')
        .insert({
          ceo_id: userData.id,
          name: teamName,
        })
        .select()
        .single();

      if (teamError) throw teamError;

      await supabase
        .from('users')
        .update({ team_id: team.id })
        .eq('id', userData.id);

      setTeamId(team.id);
      setTeamCreated(true);
      toast.success('Team created! Now add your team members.');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create team');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = () => {
    if (!memberForm.name || !memberForm.role) {
      toast.error('Please fill in all fields');
      return;
    }

    const emailUsername = memberForm.name.toLowerCase().replace(/\s+/g, '.');
    const email = `${emailUsername}@${teamDomain}`;
    const tempPassword = generateTempPassword();

    const newMember: TeamMember = {
      name: memberForm.name,
      role: memberForm.role,
      email,
      tempPassword,
    };

    setMembers([...members, newMember]);
    setMemberForm({ name: '', role: '' });
    setModalOpen(false);
    toast.success('Member added to list');
  };

  const handleRemoveMember = (index: number) => {
    setMembers(members.filter((_, i) => i !== index));
    toast.success('Member removed');
  };

  const copyToClipboard = async (text: string, index: number) => {
    await navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
    toast.success('Copied to clipboard');
  };

  const handleConfirmTeam = async () => {
    if (members.length === 0) {
      toast.error('Please add at least one team member');
      return;
    }

    setLoading(true);

    try {
      for (const member of members) {
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: member.email,
          password: member.tempPassword,
        });

        if (authError) throw authError;
        if (!authData.user) throw new Error('Failed to create auth user');

        const { error: userError } = await supabase
          .from('users')
          .insert({
            auth_id: authData.user.id,
            email: member.email,
            phone: '',
            website: '',
            role: 'team',
            team_id: teamId,
            temp_password: member.tempPassword,
          });

        if (userError) throw userError;
      }

      toast.success('Team members created successfully!');
      router.push('/dashboard/ceo');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create team members');
      setLoading(false);
    }
  };

  const teamLoginUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/team-login?team_id=${teamId}`
    : '';

  if (!teamCreated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Target className="w-12 h-12 text-navy mx-auto mb-4" />
            <h1 className="text-3xl font-bold mb-2">Create Your Team</h1>
            <p className="text-muted-foreground">
              Set up your recruiting team to get started
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Team Information</CardTitle>
              <CardDescription>
                Enter your team details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateTeam} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="teamName">Team Name *</Label>
                  <Input
                    id="teamName"
                    type="text"
                    placeholder="Acme Recruiting"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="teamDomain">Team Domain *</Label>
                  <Input
                    id="teamDomain"
                    type="text"
                    placeholder="acme.com"
                    value={teamDomain}
                    onChange={(e) => setTeamDomain(e.target.value)}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Team member emails will be generated using this domain
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-navy hover:bg-navy/90"
                  disabled={loading}
                >
                  {loading ? 'Creating team...' : 'Create Team'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-background">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <Target className="w-12 h-12 text-navy mb-4" />
          <h1 className="text-3xl font-bold mb-2">Add Team Members</h1>
          <p className="text-muted-foreground">
            Add your team members and share their credentials
          </p>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Team Members</CardTitle>
                  <CardDescription>
                    Add members to {teamName}
                  </CardDescription>
                </div>
                <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-navy hover:bg-navy/90">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Member
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Team Member</DialogTitle>
                      <DialogDescription>
                        Enter the member details. Credentials will be generated automatically.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Label htmlFor="memberName">Full Name *</Label>
                        <Input
                          id="memberName"
                          type="text"
                          placeholder="John Doe"
                          value={memberForm.name}
                          onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="memberRole">Role *</Label>
                        <Input
                          id="memberRole"
                          type="text"
                          placeholder="Recruiter"
                          value={memberForm.role}
                          onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })}
                        />
                      </div>
                      <Button
                        onClick={handleAddMember}
                        className="w-full bg-navy hover:bg-navy/90"
                      >
                        <UserPlus className="w-4 h-4 mr-2" />
                        Add to Team
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {members.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <UserPlus className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No team members added yet</p>
                  <p className="text-sm">Click "Add Member" to get started</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Temp Password</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {members.map((member, index) => (
                        <TableRow key={index}>
                          <TableCell className="font-medium">{member.name}</TableCell>
                          <TableCell>{member.role}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="text-sm">{member.email}</span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyToClipboard(member.email, index * 2)}
                                className="h-6 w-6 p-0"
                              >
                                {copiedIndex === index * 2 ? (
                                  <Check className="w-3 h-3 text-green-500" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <code className="text-xs bg-muted px-2 py-1 rounded">
                                {member.tempPassword}
                              </code>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyToClipboard(member.tempPassword, index * 2 + 1)}
                                className="h-6 w-6 p-0"
                              >
                                {copiedIndex === index * 2 + 1 ? (
                                  <Check className="w-3 h-3 text-green-500" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveMember(index)}
                              className="text-destructive hover:text-destructive"
                            >
                              Remove
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {members.length > 0 && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Shareable Team Login Link</CardTitle>
                  <CardDescription>
                    Share this link with your team members
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Input
                      value={teamLoginUrl}
                      readOnly
                      className="font-mono text-sm"
                    />
                    <Button
                      variant="outline"
                      onClick={() => copyToClipboard(teamLoginUrl, -1)}
                    >
                      {copiedIndex === -1 ? (
                        <Check className="w-4 h-4 text-green-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end gap-4">
                <Button
                  variant="outline"
                  onClick={() => router.push('/dashboard/ceo')}
                >
                  Skip for Now
                </Button>
                <Button
                  onClick={handleConfirmTeam}
                  disabled={loading}
                  className="bg-navy hover:bg-navy/90"
                >
                  {loading ? 'Creating accounts...' : 'Confirm & Create Accounts'}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
