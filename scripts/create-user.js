const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://fvplyilbtdyfnnzljrkt.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ2cGx5aWxidGR5Zm5uemxqcmt0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY2MjI0MTEsImV4cCI6MjA4MjE5ODQxMX0.l41KFTmjKMPZeM0XrgtbK9yvtGwui9SBJMo-RXsz2FY';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function createUser() {
  try {
    console.log('Creating user account...');

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: 'tyler@gmail.com',
      password: 'Steve123',
    });

    if (authError) {
      console.error('Auth error:', authError);
      return;
    }

    if (!authData.user) {
      console.error('User creation failed - no user returned');
      return;
    }

    console.log('Auth user created:', authData.user.id);

    const { data: team, error: teamError } = await supabase
      .from('teams')
      .insert({
        ceo_id: authData.user.id,
        name: 'Tyler\'s Team',
      })
      .select()
      .single();

    if (teamError) {
      console.error('Team error:', teamError);
      return;
    }

    console.log('Team created:', team.id);

    const { error: userError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        email: 'tyler@gmail.com',
        phone: null,
        website: null,
        role: 'ceo',
        team_id: team.id,
      });

    if (userError) {
      console.error('User profile error:', userError);
      return;
    }

    console.log('✅ User created successfully!');
    console.log('Email: tyler@gmail.com');
    console.log('Password: Steve123');
    console.log('Role: CEO');
    console.log('Team ID:', team.id);

  } catch (error) {
    console.error('Unexpected error:', error);
  }
}

createUser();
