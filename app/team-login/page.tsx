'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { signIn } from '@/lib/supabase/auth';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';

export default function TeamLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const teamId = searchParams.get('team_id');

  useEffect(() => {
    const fetchTeamName = async () => {
      if (teamId) {
        const { data } = await supabase
          .from('teams')
          .select('name')
          .eq('id', teamId)
          .maybeSingle();

        if (data) {
          setTeamName(data.name);
        }
      }
    };

    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        router.push('/dashboard/team');
      }
    };

    fetchTeamName();
    checkAuth();
  }, [teamId, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = await signIn(formData.email, formData.password);

      const { data: userData } = await supabase
        .from('users')
        .select('role, team_id')
        .eq('auth_id', data.user.id)
        .maybeSingle();

      if (userData?.role !== 'team') {
        toast.error('This login page is for team members only');
        await supabase.auth.signOut();
        setLoading(false);
        return;
      }

      if (teamId && userData?.team_id !== teamId) {
        toast.error('You are not a member of this team');
        await supabase.auth.signOut();
        setLoading(false);
        return;
      }

      toast.success('Welcome to the team!');
      router.refresh();
      router.push('/dashboard/team');
    } catch (error: any) {
      toast.error(error.message || 'Invalid email or password');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Target className="w-8 h-8 text-navy mx-auto mb-4" />
          <h1 className="text-3xl font-bold mb-2">Team Member Login</h1>
          {teamName && (
            <p className="text-muted-foreground">
              Log in to {teamName}
            </p>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Team Login</CardTitle>
            <CardDescription>
              Enter your credentials provided by your team admin
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@company.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Use the temporary password provided by your admin
                </p>
              </div>

              <Button
                type="submit"
                className="w-full bg-navy hover:bg-navy/90"
                disabled={loading}
              >
                {loading ? 'Logging in...' : 'Log In'}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-muted-foreground">
              Need help? Contact your team administrator
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
