import { supabase } from './client';

export async function signUp(email: string, password: string, userData: {
  phone: string;
  website: string;
  role: 'ceo' | 'team';
}) {
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (authError) throw authError;
  if (!authData.user) throw new Error('User creation failed');

  const { error: userError } = await supabase
    .from('users')
    .insert({
      auth_id: authData.user.id,
      email,
      phone: userData.phone,
      website: userData.website,
      role: userData.role,
      team_id: null,
    });

  if (userError) throw userError;

  return authData;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
}

export async function getUserProfile(authId: string) {
  const { data, error } = await supabase
    .from('users')
    .select('*, teams(*)')
    .eq('auth_id', authId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function getTeamId(authId: string) {
  const { data: user, error } = await supabase
    .from('users')
    .select('id, team_id, role')
    .eq('auth_id', authId)
    .maybeSingle();

  if (error) throw error;

  if (user?.role === 'ceo') {
    const { data: team } = await supabase
      .from('teams')
      .select('id')
      .eq('ceo_id', user.id)
      .maybeSingle();
    return team?.id || user?.team_id;
  }

  return user?.team_id;
}

export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) throw error;
}
