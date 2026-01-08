'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Search, Copy, Eye, EyeOff, X, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';

interface TeamMember {
  id: string;
  email: string;
  role: string;
  chat_permission: boolean;
  created_at: string;
  scrapes_count?: number;
  generated_password?: string;
}

export default function TeamManagementPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [filteredMembers, setFilteredMembers] = useState<TeamMember[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [currentTeamId, setCurrentTeamId] = useState<string | null>(null);
  const [newMemberForm, setNewMemberForm] = useState({
    name: '',
    email: '',
    role: 'team',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadTeamMembers = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || !mounted) {
          router.push('/login');
          return;
        }

        const { data: userData } = await supabase
          .from('users')
          .select('role, team_id')
          .eq('auth_id', user.id)
          .maybeSingle();

        if (!userData || userData.role !== 'ceo') {
          router.push('/dashboard');
          return;
        }

        if (mounted) setCurrentTeamId(userData.team_id);

        const { data: teamMembers, error } = await supabase
          .from('users')
          .select('id, email, role, chat_permission, created_at')
          .eq('team_id', userData.team_id)
          .eq('role', 'team')
          .order('created_at', { ascending: false });

        if (error) throw error;

        const membersWithCounts = await Promise.all(
          (teamMembers || []).map(async (member) => {
            const { count } = await supabase
              .from('scrapes')
              .select('*', { count: 'exact', head: true })
              .eq('team_id', userData.team_id);

            return {
              ...member,
              scrapes_count: count || 0,
            };
          })
        );

        if (mounted) {
          setMembers(membersWithCounts);
          setFilteredMembers(membersWithCounts);
        }
      } catch (error) {
        console.error('Failed to load team members:', error);
        if (mounted) toast.error('Failed to load team members', { position: 'top-center' });
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadTeamMembers();

    const channel = supabase
      .channel('team-members-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'users',
        },
        () => {
          if (mounted) loadTeamMembers();
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [router]);

  useEffect(() => {
    const filtered = members.filter(
      (member) =>
        member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.role.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredMembers(filtered);
  }, [searchQuery, members]);

  const handleToggleChatPermission = async (memberId: string, currentPermission: boolean) => {
    try {
      const { error } = await supabase
        .from('users')
        .update({ chat_permission: !currentPermission })
        .eq('id', memberId);

      if (error) throw error;

      setMembers((prev) =>
        prev.map((member) =>
          member.id === memberId
            ? { ...member, chat_permission: !currentPermission }
            : member
        )
      );

      toast.success('Updated', { position: 'top-center' });
    } catch (error: any) {
      console.error('Failed to update chat permission:', error);
      toast.error(error.message || 'Failed to update permission', { position: 'top-center' });
    }
  };

  const handleAddMember = async () => {
    if (!newMemberForm.name || !newMemberForm.email) {
      toast.error('Name and email are required', { position: 'top-center' });
      return;
    }

    if (!currentTeamId) {
      toast.error('Team not found', { position: 'top-center' });
      return;
    }

    setIsSubmitting(true);
    try {
      const generatedPassword = Math.random().toString(36).slice(-8);

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: newMemberForm.email,
        password: generatedPassword,
      });

      if (authError) throw authError;

      if (authData.user) {
        const { error: userError } = await supabase.from('users').insert({
          auth_id: authData.user.id,
          email: newMemberForm.email,
          role: 'team',
          team_id: currentTeamId,
          chat_permission: true,
        });

        if (userError) throw userError;

        toast.success(`Member added! Password: ${generatedPassword}`, {
          position: 'top-center',
          duration: 10000,
        });

        setShowAddModal(false);
        setNewMemberForm({ name: '', email: '', role: 'team' });
      }
    } catch (error: any) {
      console.error('Failed to add member:', error);
      toast.error(error.message || 'Failed to add member', { position: 'top-center' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevokeMember = async () => {
    if (!selectedMember) return;

    try {
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', selectedMember.id);

      if (error) throw error;

      toast.success('Account revoked', { position: 'top-center' });
      setShowRevokeModal(false);
      setSelectedMember(null);
    } catch (error: any) {
      console.error('Failed to revoke member:', error);
      toast.error(error.message || 'Failed to revoke member', { position: 'top-center' });
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`, { position: 'top-center' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="text-[#E0E0E0]">Loading team members...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#1A1B1E] text-[#E0E0E0] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Team Management</h1>
            <p className="text-[#E0E0E0]/70">Manage your team members and their permissions</p>
          </div>
          <Button
            onClick={() => setShowAddModal(true)}
            className="bg-[#2c12f3] hover:brightness-110 text-white transition-all duration-300"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Member
          </Button>
        </div>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#E0E0E0]/50" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or role..."
              className="pl-10 bg-[#2C2D30] border-[#2c12f3]/30 focus:border-[#2c12f3] text-[#E0E0E0]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredMembers.map((member, index) => (
            <Card
              key={member.id}
              onClick={() => {
                setSelectedMember(member);
                setShowProfileModal(true);
                setShowPassword(false);
              }}
              className="bg-[#2C2D30] border-none rounded-lg p-6 transition-all duration-300 hover:shadow-[0_0_20px_rgba(0,31,63,0.5)] cursor-pointer animate-in fade-in"
              style={{
                minWidth: '350px',
                animationDelay: `${index * 50}ms`,
              }}
            >
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-[#E0E0E0]">{member.email}</h3>
                  <p className="text-sm text-[#E0E0E0]/70">Team Member</p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#E0E0E0]/70">Scrapes:</span>
                    <Badge className="bg-[#2c12f3] text-white">{member.scrapes_count || 0}</Badge>
                  </div>
                </div>

                <div
                  className="flex items-center justify-between"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={member.chat_permission}
                      onCheckedChange={() =>
                        handleToggleChatPermission(member.id, member.chat_permission)
                      }
                      className="data-[state=checked]:bg-[#2c12f3]"
                    />
                    <span className="text-sm text-[#E0E0E0]/70">
                      Chat {member.chat_permission ? 'enabled' : 'disabled'}
                    </span>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedMember(member);
                      setShowRevokeModal(true);
                    }}
                    className="border-red-600 text-red-600 hover:bg-red-600/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {filteredMembers.length === 0 && (
          <div className="text-center py-12 text-[#E0E0E0]/70">
            <p className="text-lg mb-4">
              {searchQuery ? 'No members found' : 'No team members yet'}
            </p>
            <p className="text-sm">
              {searchQuery ? 'Try a different search' : 'Add your first team member to get started'}
            </p>
          </div>
        )}
      </div>

      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="bg-[#1A1B1E] border-[#2c12f3] text-[#E0E0E0] max-w-md animate-in fade-in zoom-in-95 duration-300">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Add Team Member</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={newMemberForm.name}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, name: e.target.value })}
                placeholder="John Doe"
                className="bg-[#2C2D30] border-[#2c12f3]/30 focus:border-[#2c12f3] text-[#E0E0E0]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={newMemberForm.email}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, email: e.target.value })}
                placeholder="john@company.com"
                className="bg-[#2C2D30] border-[#2c12f3]/30 focus:border-[#2c12f3] text-[#E0E0E0]"
              />
            </div>

            <p className="text-xs text-[#E0E0E0]/70">
              A temporary password will be generated and displayed after creation.
            </p>
          </div>

          <DialogFooter className="gap-3">
            <Button
              variant="outline"
              onClick={() => setShowAddModal(false)}
              className="border-[#2c12f3]/30 text-[#E0E0E0] hover:bg-[#2C2D30]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddMember}
              disabled={isSubmitting}
              className="bg-[#2c12f3] hover:brightness-110 text-white transition-all duration-300"
            >
              {isSubmitting ? 'Adding...' : 'Add Member'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showProfileModal} onOpenChange={setShowProfileModal}>
        <DialogContent className="bg-[#1A1B1E] border-[#2c12f3] text-[#E0E0E0] max-w-md animate-in fade-in zoom-in-95 duration-300">
          <DialogHeader>
            <div className="flex justify-between items-start">
              <DialogTitle className="text-2xl font-bold">Member Profile</DialogTitle>
              <button
                onClick={() => setShowProfileModal(false)}
                className="text-[#E0E0E0]/70 hover:text-[#E0E0E0] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </DialogHeader>

          {selectedMember && (
            <div className="space-y-6 mt-4">
              <div className="space-y-2">
                <Label className="text-sm text-[#E0E0E0]/70">Email</Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={selectedMember.email}
                    readOnly
                    className="bg-[#2C2D30] border-[#2c12f3]/30 text-[#E0E0E0] flex-1"
                  />
                  <Button
                    size="sm"
                    onClick={() => copyToClipboard(selectedMember.email, 'Email')}
                    className="bg-[#2c12f3] hover:brightness-110 text-white"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm text-[#E0E0E0]/70">Password</Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={selectedMember.generated_password || '••••••••'}
                    type={showPassword ? 'text' : 'password'}
                    readOnly
                    className="bg-[#2C2D30] border-[#2c12f3]/30 text-[#E0E0E0] flex-1"
                  />
                  <Button
                    size="sm"
                    onClick={() => setShowPassword(!showPassword)}
                    className="bg-[#2C2D30] hover:bg-[#2c12f3]/20 text-[#E0E0E0]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                  {selectedMember.generated_password && (
                    <Button
                      size="sm"
                      onClick={() =>
                        copyToClipboard(selectedMember.generated_password!, 'Password')
                      }
                      className="bg-[#2c12f3] hover:brightness-110 text-white"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  )}
                </div>
                <p className="text-xs text-[#E0E0E0]/50">
                  Password can only be revealed if saved during member creation
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-sm text-[#E0E0E0]/70">Joined</Label>
                <Input
                  value={new Date(selectedMember.created_at).toLocaleDateString()}
                  readOnly
                  className="bg-[#2C2D30] border-[#2c12f3]/30 text-[#E0E0E0]"
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showRevokeModal} onOpenChange={setShowRevokeModal}>
        <DialogContent className="bg-[#1A1B1E] border-[#2c12f3] text-[#E0E0E0] max-w-md animate-in fade-in zoom-in-95 duration-300">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Revoke Access</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <p className="text-[#E0E0E0]">
              Revoke {selectedMember?.email}? This deletes their access but keeps their data.
            </p>
            <p className="text-sm text-[#E0E0E0]/70">This action cannot be undone.</p>
          </div>

          <DialogFooter className="gap-3">
            <Button
              variant="outline"
              onClick={() => setShowRevokeModal(false)}
              className="border-[#2c12f3]/30 text-[#E0E0E0] hover:bg-[#2C2D30]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleRevokeMember}
              className="bg-red-600 hover:brightness-110 text-white transition-all duration-300"
            >
              Revoke Access
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
