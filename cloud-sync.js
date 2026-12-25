/* Mandarin Quest cloud sync — Supabase Auth + per-user JSON snapshot. */
(() => {
  const CONFIG_KEY = 'mandarinQuest.syncConfig.v1';
  const APP_PREFIX = 'mandarinQuest.';
  const EXCLUDED = new Set([CONFIG_KEY]);
  const $ = id => document.getElementById(id);
  let client = null, user = null, syncing = false, timer = null, ready = false;

  function status(message) { $('mqSyncStatus').textContent = message; }
  function readConfig() {
    try { return JSON.parse(localStorage.getItem(CONFIG_KEY) || '{}'); }
    catch (_) { return {}; }
  }
  function saveConfig() {
    const config = {
      url: $('mqSupabaseUrl').value.trim(),
      key: $('mqPublishableKey').value.trim()
    };
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    return config;
  }
  function appSnapshot() {
    const payload = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(APP_PREFIX) && !EXCLUDED.has(key)) {
        payload[key] = localStorage.getItem(key);
      }
    }
    return payload;
  }
  function restoreSnapshot(payload) {
    syncing = true;
    try {
      Object.keys(payload || {}).forEach(key => {
        if (key.startsWith(APP_PREFIX) && !EXCLUDED.has(key) &&
            typeof payload[key] === 'string') {
          localStorage.setItem(key, payload[key]);
        }
      });
    } finally {
      syncing = false;
    }
    // Reload the app's in-memory vocabulary and refresh visible sections.
    if (typeof load === 'function') load();
    if (typeof render === 'function') render();
    if (typeof renderPinyinFocus === 'function') renderPinyinFocus();
    if (typeof renderConnections === 'function') renderConnections();
    if (typeof renderFamilyStats === 'function') renderFamilyStats();
    if (typeof renderWritingStats === 'function') renderWritingStats();
  }
  async function connect() {
    const config = saveConfig();
    if (!config.url || !config.key) throw new Error('Enter your Supabase Project URL and publishable key first.');
    if (!window.supabase || !window.supabase.createClient) throw new Error('Supabase library did not load. Check your internet connection and reload.');
    client = window.supabase.createClient(config.url, config.key);
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (data.session) {
      user = data.session.user;
      await initialSync();
      showSignedIn();
    }
    return client;
  }
  function showSignedIn() {
    $('mqSignedIn').textContent = user ? 'Signed in as ' + user.email : 'Not signed in';
    $('mqSignOut').classList.toggle('hidden', !user);
  }
  async function initialSync() {
    if (!client || !user) return;
    status('Checking your cloud copy…');
    const { data, error } = await client.from('mandarin_quest_sync')
      .select('payload, updated_at').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    if (data && data.payload) {
      restoreSnapshot(data.payload);
      status('Your Mandarin Quest data was restored from the cloud.');
    } else {
      await uploadSnapshot();
      status('Your existing data has been saved to your cloud account.');
    }
    ready = true;
  }
  async function uploadSnapshot() {
    if (!client || !user || syncing) return;
    const payload = appSnapshot();
    const { error } = await client.from('mandarin_quest_sync').upsert({
      user_id: user.id, payload, updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });
    if (error) throw error;
    status('Synced just now.');
  }
  function scheduleSync() {
    if (!user || !ready || syncing) return;
    clearTimeout(timer);
    timer = setTimeout(() => uploadSnapshot().catch(e => status('Sync error: ' + e.message)), 1800);
  }
  async function signUp() {
    await connect();
    const email = $('mqEmail').value.trim(), password = $('mqPassword').value;
    if (!email || !password) throw new Error('Enter your email address and a password.');
    const { data, error } = await client.auth.signUp({ email, password });
    if (error) throw error;
    if (data.session) {
      user = data.user;
      await initialSync();
      showSignedIn();
    } else {
      status('Account created. Check your email and confirm your address, then return here and sign in.');
    }
  }
  async function signIn() {
    await connect();
    const email = $('mqEmail').value.trim(), password = $('mqPassword').value;
    if (!email || !password) throw new Error('Enter your email address and password.');
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    user = data.user;
    await initialSync();
    showSignedIn();
  }
  async function signOut() {
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) throw error;
    user = null; ready = false; showSignedIn();
    status('Signed out. Your data remains on this device.');
  }
  function report(promise) {
    status('Please wait…');
    promise.catch(e => status('Could not complete that step: ' + e.message));
  }
  function init() {
    const config = readConfig();
    $('mqSupabaseUrl').value = config.url || 'https://mrzuahdormbhymgxzrfj.supabase.co';
    $('mqPublishableKey').value = config.key || '';
    $('mqSaveConfig').onclick = () => {
      try { saveConfig(); status('Supabase settings saved on this device.'); }
      catch (e) { status(e.message); }
    };
    $('mqSignUp').onclick = () => report(signUp());
    $('mqSignIn').onclick = () => report(signIn());
    $('mqSignOut').onclick = () => report(signOut());
    $('mqSyncNow').onclick = () => report(uploadSnapshot());
    $('mqPublishableKey').addEventListener('change', () => { saveConfig(); });
    // Watch the app's existing localStorage writes without changing its data model.
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      originalSetItem.call(this, key, value);
      if (this === localStorage && key && key.startsWith(APP_PREFIX) && !EXCLUDED.has(key)) scheduleSync();
    };
    connect().then(() => {
      if (client) {
        client.auth.onAuthStateChange((_event, session) => {
          user = session ? session.user : null;
          showSignedIn();
          if (user && !ready) initialSync().catch(e => status('Sync error: ' + e.message));
        });
      }
      showSignedIn();
    }).catch(e => status('Enter your publishable key, then save settings: ' + e.message));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
