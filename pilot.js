'use strict';
const client = window.supabase.createClient('https://lyvzsasbkpgxvtzpsilm.supabase.co',
  'sb_publishable_rG4bxcGbU54G1b1SovSCjA_hod3Wu7A', {auth: {flowType: 'pkce'}});
const statusText = document.querySelector('#status');
const login = document.querySelector('#login');
const logout = document.querySelector('#logout');
async function loadMembership() {
  const {data, error} = await client.auth.getSession();
  if (error) throw error;
  login.hidden = Boolean(data.session);
  logout.hidden = !data.session;
  if (!data.session) {
    statusText.textContent = 'Sign in with your invited Google account.';
    return;
  }
  const result = await client.from('junto_members').select('display_name').maybeSingle();
  if (result.error) throw result.error;
  document.querySelector('#member-actions').hidden = !result.data;
  statusText.textContent = result.data ? 'Welcome, ' + result.data.display_name + '. Your membership is active.' : 'Your account is awaiting member approval.';
}
login.onclick = async () => {
  const {error} = await client.auth.signInWithOAuth({provider:'google', options:{redirectTo:location.origin + location.pathname}});
  if (error) statusText.textContent = 'Google sign-in could not start. Please try again.';
};
logout.onclick = async () => {
  const {error} = await client.auth.signOut({scope:'local'});
  if (!error) location.reload();
  else statusText.textContent = 'Sign-out failed. Please retry.';
};
loadMembership().catch(() => {statusText.textContent = 'Could not verify membership. Refresh to try again.';});
