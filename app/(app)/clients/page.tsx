'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, ExternalLink, ChevronDown, ChevronUp, X, Edit, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { getTeamId } from '@/lib/supabase/auth';

interface Role {
  id: string;
  title: string;
  description: string;
  pay: number;
  type: 'gig' | 'parttime' | 'fulltime';
}

interface Client {
  id: string;
  name: string;
  website: string;
  roles: Role[];
  created_at: string;
}

interface FormData {
  name: string;
  website: string;
  roles: Role[];
}

const URL_REGEX = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentTeamId, setCurrentTeamId] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [saveTimeout, setSaveTimeout] = useState<NodeJS.Timeout | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState<FormData>({
    name: '',
    website: '',
    roles: [],
  });

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || !mounted) return;

        const { data: userData } = await supabase
          .from('users')
          .select('id, team_id')
          .eq('auth_id', user.id)
          .maybeSingle();

        if (!userData || !mounted) return;

        setCurrentUserId(userData.id);
        setCurrentTeamId(userData.team_id);

        const { data, error } = await supabase
          .from('clients')
          .select('*')
          .eq('team_id', userData.team_id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        if (mounted) setClients(data || []);
      } catch (error) {
        console.error('Failed to load clients:', error);
        if (mounted) {
          toast.error('Failed to load clients', {
            position: 'top-center',
            action: {
              label: 'Retry',
              onClick: () => initialize(),
            },
          });
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initialize();

    const channel = supabase
      .channel('clients-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'clients',
        },
        () => {
          if (mounted) initialize();
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (showModal && currentUserId) {
      loadDraft();
    } else {
      if (draftId) {
        deleteDraft();
      }
    }
  }, [showModal, currentUserId]);

  const loadDraft = async () => {
    if (!currentUserId) return;

    try {
      const { data, error } = await supabase
        .from('drafts')
        .select('*')
        .eq('user_id', currentUserId)
        .eq('draft_type', 'client')
        .eq('client_id', editingClient?.id || null)
        .maybeSingle();

      if (error) throw error;

      if (data && !editingClient) {
        setFormData(data.draft_data as FormData);
        setDraftId(data.id);
        toast.info('Draft restored', { position: 'top-center' });
      }
    } catch (error) {
      console.error('Failed to load draft:', error);
    }
  };

  const saveDraft = useCallback(async (data: FormData) => {
    if (!currentUserId) return;

    try {
      const draftData = {
        user_id: currentUserId,
        client_id: editingClient?.id || null,
        draft_type: 'client',
        draft_data: data,
      };

      if (draftId) {
        const { error } = await supabase
          .from('drafts')
          .update({ draft_data: data, updated_at: new Date().toISOString() })
          .eq('id', draftId);

        if (error) throw error;
      } else {
        const { data: newDraft, error } = await supabase
          .from('drafts')
          .insert(draftData)
          .select()
          .single();

        if (error) throw error;
        if (newDraft) setDraftId(newDraft.id);
      }
    } catch (error) {
      console.error('Failed to save draft:', error);
    }
  }, [currentUserId, draftId, editingClient]);

  const deleteDraft = async () => {
    if (!draftId) return;

    try {
      await supabase.from('drafts').delete().eq('id', draftId);
      setDraftId(null);
    } catch (error) {
      console.error('Failed to delete draft:', error);
    }
  };

  const handleFormChange = (newData: FormData) => {
    setFormData(newData);
    setValidationErrors({});

    if (saveTimeout) clearTimeout(saveTimeout);

    const timeout = setTimeout(() => {
      saveDraft(newData);
    }, 1000);

    setSaveTimeout(timeout);
  };

  const addRole = () => {
    const newRole: Role = {
      id: Math.random().toString(36).substr(2, 9),
      title: '',
      description: '',
      pay: 0,
      type: 'fulltime',
    };
    handleFormChange({ ...formData, roles: [...formData.roles, newRole] });
  };

  const updateRole = (id: string, field: keyof Role, value: any) => {
    handleFormChange({
      ...formData,
      roles: formData.roles.map((role) =>
        role.id === id ? { ...role, [field]: value } : role
      ),
    });
  };

  const removeRole = (id: string) => {
    handleFormChange({
      ...formData,
      roles: formData.roles.filter((role) => role.id !== id),
    });
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = 'Client name is required';
    } else if (formData.name.trim().length < 3) {
      errors.name = 'Client name must be at least 3 characters';
    }

    if (!formData.website.trim()) {
      errors.website = 'Website URL is required';
    } else if (!URL_REGEX.test(formData.website.trim())) {
      errors.website = 'Please enter a valid website URL';
    }

    formData.roles.forEach((role, index) => {
      if (!role.title.trim()) {
        errors[`role_${index}_title`] = 'Role title is required';
      }

      if (!role.description.trim()) {
        errors[`role_${index}_description`] = 'Role description is required';
      } else if (role.description.trim().length < 50) {
        errors[`role_${index}_description`] = 'Role description must be at least 50 characters';
      }

      if (role.pay <= 0) {
        errors[`role_${index}_pay`] = 'Pay must be greater than 0';
      }

      if (!role.type) {
        errors[`role_${index}_type`] = 'Role type is required';
      }
    });

    setValidationErrors(errors);

    if (Object.keys(errors).length > 0) {
      toast.error('Please fix validation errors', { position: 'top-center' });
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      if (!currentTeamId) throw new Error('Team not found');

      let normalizedWebsite = formData.website.trim();
      if (!normalizedWebsite.startsWith('http://') && !normalizedWebsite.startsWith('https://')) {
        normalizedWebsite = 'https://' + normalizedWebsite;
      }

      if (editingClient) {
        const { error } = await supabase
          .from('clients')
          .update({
            name: formData.name.trim(),
            website: normalizedWebsite,
            roles: formData.roles,
          })
          .eq('id', editingClient.id);

        if (error) throw error;
        toast.success('Client updated', { position: 'top-center' });
      } else {
        const { error } = await supabase.from('clients').insert({
          team_id: currentTeamId,
          name: formData.name.trim(),
          website: normalizedWebsite,
          roles: formData.roles,
        });

        if (error) throw error;
        toast.success('Client added', { position: 'top-center' });
      }

      setShowModal(false);
      setEditingClient(null);
      setFormData({ name: '', website: '', roles: [] });
      if (draftId) await deleteDraft();
    } catch (error: any) {
      console.error('Failed to save client:', error);
      toast.error(error.message || 'Failed to save client', {
        position: 'top-center',
        action: {
          label: 'Retry',
          onClick: handleSubmit,
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClient = (client: Client) => {
    setEditingClient(client);
    setFormData({
      name: client.name,
      website: client.website,
      roles: client.roles || [],
    });
    setShowModal(true);
  };

  const toggleExpand = (clientId: string) => {
    const newExpanded = new Set(expandedClients);
    if (newExpanded.has(clientId)) {
      newExpanded.delete(clientId);
    } else {
      newExpanded.add(clientId);
    }
    setExpandedClients(newExpanded);
  };

  const handleModalClose = () => {
    setShowModal(false);
    setEditingClient(null);
    setFormData({ name: '', website: '', roles: [] });
    setValidationErrors({});
  };

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'fulltime':
        return 'bg-gradient-to-r from-[#4169E1] to-[#5B8DEF] text-white';
      case 'parttime':
        return 'bg-[#4169E1]/70 text-white';
      case 'gig':
        return 'bg-[#4169E1]/50 text-white';
      default:
        return 'bg-[#4169E1] text-white';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#0f1419]">
        <div className="text-gray-300">Loading clients...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f1419] p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2 text-white">Clients</h1>
            <p className="text-gray-400">Manage your client companies and their open roles</p>
          </div>
          <Button
            onClick={() => {
              setEditingClient(null);
              setFormData({ name: '', website: '', roles: [] });
              setShowModal(true);
            }}
            className="bg-gradient-to-r from-[#4169E1] to-[#5B8DEF] hover:from-[#3557c7] hover:to-[#4a7cd5] text-white shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Client
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clients.map((client) => (
            <Card
              key={client.id}
              className="bg-gradient-to-br from-[#1a1f2e] to-[#252b3b] border-[#3a3f4b] rounded-lg p-6 transition-all duration-300 hover:shadow-lg hover:shadow-[#4169E1]/20 relative group"
              style={{ minWidth: '300px', minHeight: '200px' }}
            >
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleEditClient(client)}
                className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[#4169E1] hover:bg-[#5B8DEF] text-white"
              >
                <Edit className="w-4 h-4" />
              </Button>

              <h3 className="text-lg font-bold mb-2 text-white pr-10">{client.name}</h3>
              {client.website && (
                <a
                  href={client.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#4169E1] hover:text-[#5B8DEF] hover:underline flex items-center gap-1 mb-4 transition-colors duration-300"
                >
                  <ExternalLink className="w-4 h-4" />
                  Visit Website
                </a>
              )}

              {client.roles && client.roles.length > 0 && (
                <div className="space-y-2">
                  <button
                    onClick={() => toggleExpand(client.id)}
                    className="w-full flex justify-between items-center text-sm font-medium text-gray-300 hover:text-[#4169E1] transition-colors duration-300"
                  >
                    <span>{client.roles.length} Role{client.roles.length !== 1 ? 's' : ''}</span>
                    {expandedClients.has(client.id) ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  {expandedClients.has(client.id) && (
                    <div className="space-y-3 mt-3 animate-in">
                      {client.roles.map((role: Role) => (
                        <div
                          key={role.id}
                          className="bg-[#2a2e3a] p-3 rounded-lg border border-[#3a3f4b] hover:border-[#4169E1]/50 transition-all duration-300"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-semibold text-white">{role.title}</h4>
                            <Badge className={getTypeBadgeColor(role.type)}>
                              {role.type}
                            </Badge>
                          </div>
                          {role.description && (
                            <p className="text-sm text-gray-400 mb-2 line-clamp-2">
                              {role.description}
                            </p>
                          )}
                          <p className="text-sm font-medium text-[#4169E1]">
                            ${role.pay.toLocaleString()}/yr
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>

        {clients.length === 0 && (
          <div className="text-center py-16">
            <div className="max-w-sm mx-auto">
              <div className="w-16 h-16 bg-[#4169E1]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Plus className="w-8 h-8 text-[#4169E1]" />
              </div>
              <p className="text-lg mb-2 text-white">No clients yet</p>
              <p className="text-sm text-gray-400">Add your first client to get started</p>
            </div>
          </div>
        )}
      </div>

      <Dialog open={showModal} onOpenChange={handleModalClose}>
        <DialogContent className="bg-[#1a1f2e] border-[#3a3f4b] text-white max-w-2xl max-h-[90vh] overflow-y-auto animate-scale-in">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">
              {editingClient ? 'Edit Client' : 'Add New Client'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-gray-300">Client Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleFormChange({ ...formData, name: e.target.value })}
                placeholder="Company Name (min 3 characters)"
                className={`bg-[#2a2e3a] border-[#3a3f4b] focus:border-[#4169E1] text-white ${
                  validationErrors.name ? 'border-red-500' : ''
                }`}
              />
              {validationErrors.name && (
                <div className="flex items-center gap-1 text-red-500 text-xs">
                  <AlertCircle className="w-3 h-3" />
                  {validationErrors.name}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="website" className="text-gray-300">Website *</Label>
              <Input
                id="website"
                type="url"
                value={formData.website}
                onChange={(e) => handleFormChange({ ...formData, website: e.target.value })}
                placeholder="https://company.com or company.com"
                className={`bg-[#2a2e3a] border-[#3a3f4b] focus:border-[#4169E1] text-white ${
                  validationErrors.website ? 'border-red-500' : ''
                }`}
              />
              {validationErrors.website && (
                <div className="flex items-center gap-1 text-red-500 text-xs">
                  <AlertCircle className="w-3 h-3" />
                  {validationErrors.website}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label className="text-gray-300">Roles</Label>
                <Button
                  type="button"
                  onClick={addRole}
                  size="sm"
                  className="bg-gradient-to-r from-[#4169E1] to-[#5B8DEF] hover:from-[#3557c7] hover:to-[#4a7cd5] text-white transition-all duration-300"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Role
                </Button>
              </div>

              {formData.roles.map((role, index) => (
                <Card
                  key={role.id}
                  className="bg-[#2a2e3a] border-[#3a3f4b] p-4 space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <span className="text-sm font-medium text-white">Role {index + 1}</span>
                    <button
                      onClick={() => removeRole(role.id)}
                      className="text-red-500 hover:text-red-400 transition-colors duration-300"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <Input
                      value={role.title}
                      onChange={(e) => updateRole(role.id, 'title', e.target.value)}
                      placeholder="Role Title *"
                      className={`bg-[#1a1f2e] border-[#3a3f4b] focus:border-[#4169E1] text-white ${
                        validationErrors[`role_${index}_title`] ? 'border-red-500' : ''
                      }`}
                    />
                    {validationErrors[`role_${index}_title`] && (
                      <div className="flex items-center gap-1 text-red-500 text-xs">
                        <AlertCircle className="w-3 h-3" />
                        {validationErrors[`role_${index}_title`]}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Textarea
                      value={role.description}
                      onChange={(e) => updateRole(role.id, 'description', e.target.value)}
                      placeholder="Role Description (min 50 characters) *"
                      className={`bg-[#1a1f2e] border-[#3a3f4b] focus:border-[#4169E1] text-white min-h-[80px] resize-y ${
                        validationErrors[`role_${index}_description`] ? 'border-red-500' : ''
                      }`}
                    />
                    <div className="flex items-center justify-between text-xs">
                      {validationErrors[`role_${index}_description`] ? (
                        <div className="flex items-center gap-1 text-red-500">
                          <AlertCircle className="w-3 h-3" />
                          {validationErrors[`role_${index}_description`]}
                        </div>
                      ) : (
                        <span className="text-gray-500">
                          {role.description.length}/50 characters
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label className="text-sm text-gray-300">Annual Pay *</Label>
                      <Input
                        type="number"
                        value={role.pay || ''}
                        onChange={(e) => updateRole(role.id, 'pay', parseFloat(e.target.value) || 0)}
                        placeholder="Must be > 0"
                        className={`bg-[#1a1f2e] border-[#3a3f4b] focus:border-[#4169E1] text-white ${
                          validationErrors[`role_${index}_pay`] ? 'border-red-500' : ''
                        }`}
                      />
                      {validationErrors[`role_${index}_pay`] && (
                        <div className="flex items-center gap-1 text-red-500 text-xs">
                          <AlertCircle className="w-3 h-3" />
                          {validationErrors[`role_${index}_pay`]}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm text-gray-300">Type *</Label>
                      <Select
                        value={role.type}
                        onValueChange={(value) => updateRole(role.id, 'type', value)}
                      >
                        <SelectTrigger className={`bg-[#1a1f2e] border-[#3a3f4b] focus:border-[#4169E1] text-white ${
                          validationErrors[`role_${index}_type`] ? 'border-red-500' : ''
                        }`}>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#2a2e3a] border-[#3a3f4b] text-white">
                          <SelectItem value="fulltime">Full-time</SelectItem>
                          <SelectItem value="parttime">Part-time</SelectItem>
                          <SelectItem value="gig">Gig</SelectItem>
                        </SelectContent>
                      </Select>
                      {validationErrors[`role_${index}_type`] && (
                        <div className="flex items-center gap-1 text-red-500 text-xs">
                          <AlertCircle className="w-3 h-3" />
                          {validationErrors[`role_${index}_type`]}
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              ))}

              {formData.roles.length === 0 && (
                <div className="text-center py-8 text-gray-400 border-2 border-dashed border-[#3a3f4b] rounded-lg">
                  <p className="text-sm">No roles added yet</p>
                  <p className="text-xs mt-1">Click "Add Role" to get started</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                variant="outline"
                onClick={handleModalClose}
                className="border-[#3a3f4b] text-gray-300 hover:bg-[#2a2e3a]"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="bg-gradient-to-r from-[#4169E1] to-[#5B8DEF] hover:from-[#3557c7] hover:to-[#4a7cd5] text-white transition-all duration-300"
              >
                {isSubmitting ? 'Saving...' : editingClient ? 'Update Client' : 'Save Client'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
