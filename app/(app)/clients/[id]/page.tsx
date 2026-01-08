'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Briefcase, DollarSign, Clock, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { Database, Role } from '@/lib/supabase/types';

type Client = Database['public']['Tables']['clients']['Row'];

export default function ClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    pay: '',
    type: 'fulltime' as 'gig' | 'parttime' | 'fulltime',
  });

  const loadClient = async () => {
    try {
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .eq('id', params.id as string)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        toast.error('Client not found');
        router.push('/clients');
        return;
      }

      setClient(data);
    } catch (error) {
      console.error('Failed to load client:', error);
      toast.error('Failed to load client');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClient();
  }, [params.id]);

  const handleAddRole = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!client) return;

    try {
      const existingRoles = (client.roles as Role[]) || [];
      const newRole: Role = {
        id: crypto.randomUUID(),
        title: formData.title,
        description: formData.description,
        pay: formData.pay,
        type: formData.type,
      };

      const { error } = await supabase
        .from('clients')
        .update({ roles: [...existingRoles, newRole] })
        .eq('id', client.id);

      if (error) throw error;

      toast.success('Role added successfully');
      setDialogOpen(false);
      setFormData({ title: '', description: '', pay: '', type: 'fulltime' });
      loadClient();
    } catch (error) {
      console.error('Failed to add role:', error);
      toast.error('Failed to add role');
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    if (!client) return;

    try {
      const existingRoles = (client.roles as Role[]) || [];
      const updatedRoles = existingRoles.filter((r) => r.id !== roleId);

      const { error } = await supabase
        .from('clients')
        .update({ roles: updatedRoles })
        .eq('id', client.id);

      if (error) throw error;

      toast.success('Role deleted successfully');
      loadClient();
    } catch (error) {
      console.error('Failed to delete role:', error);
      toast.error('Failed to delete role');
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'gig':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'parttime':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'fulltime':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      default:
        return '';
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="space-y-4">
          <div className="h-8 w-48 bg-card animate-pulse rounded"></div>
          <div className="h-32 bg-card animate-pulse rounded-lg"></div>
          <div className="h-64 bg-card animate-pulse rounded-lg"></div>
        </div>
      </div>
    );
  }

  if (!client) return null;

  const roles = (client.roles as Role[]) || [];

  return (
    <div className="p-8">
      <Button
        variant="ghost"
        className="mb-6"
        onClick={() => router.push('/clients')}
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Clients
      </Button>

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">{client.name}</h1>
        {client.notes && (
          <p className="text-muted-foreground">{client.notes}</p>
        )}
        {client.website && (
          <a
            href={client.website}
            target="_blank"
            rel="noopener noreferrer"
            className="text-navy hover:underline text-sm"
          >
            {client.website}
          </a>
        )}
      </div>

      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Open Roles</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-navy hover:bg-navy/90">
              <Plus className="w-4 h-4 mr-2" />
              Add Role
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Role</DialogTitle>
              <DialogDescription>
                Define a new position to fill for this client
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddRole} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Job Title *</Label>
                <Input
                  id="title"
                  placeholder="Senior Software Engineer"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Role requirements, skills needed, etc..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pay">Pay Range *</Label>
                <Input
                  id="pay"
                  placeholder="$100k - $150k"
                  value={formData.pay}
                  onChange={(e) => setFormData({ ...formData, pay: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Employment Type *</Label>
                <Select value={formData.type} onValueChange={(value: any) => setFormData({ ...formData, type: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gig">Gig</SelectItem>
                    <SelectItem value="parttime">Part-Time</SelectItem>
                    <SelectItem value="fulltime">Full-Time</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-navy hover:bg-navy/90">
                  Add Role
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {roles.length === 0 ? (
        <Card className="border-border">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Briefcase className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No roles yet</h3>
            <p className="text-muted-foreground text-center mb-6 max-w-md">
              Add your first role to start finding candidates for this client.
            </p>
            <Button className="bg-navy hover:bg-navy/90" onClick={() => setDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add First Role
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {roles.map((role) => (
            <Card key={role.id} className="border-border">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="mb-2">{role.title}</CardTitle>
                    <div className="flex items-center gap-2 mb-3">
                      <Badge variant="outline" className={getTypeColor(role.type)}>
                        {role.type === 'gig' && <><Clock className="w-3 h-3 mr-1" /> Gig</>}
                        {role.type === 'parttime' && <><Clock className="w-3 h-3 mr-1" /> Part-Time</>}
                        {role.type === 'fulltime' && <><Clock className="w-3 h-3 mr-1" /> Full-Time</>}
                      </Badge>
                      <Badge variant="outline">
                        <DollarSign className="w-3 h-3 mr-1" />
                        {role.pay}
                      </Badge>
                    </div>
                    <CardDescription>{role.description}</CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive/80"
                    onClick={() => handleDeleteRole(role.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">
                  Start Scrape
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
