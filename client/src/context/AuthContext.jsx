import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined = still checking
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;

  const loadProfile = useCallback(async () => {
    if (!userId) return setProfile(null);
    setProfileLoading(true);
    try {
      setProfile(await api.get('/auth/me'));
    } catch {
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const login = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Incorrect email or password' : error.message);
    const me = await api.get('/auth/me');
    setProfile(me);
    return me;
  };

  const register = async (form) => {
    await api.post('/auth/register', form, { auth: false });
    return login(form.email, form.password);
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  const loading = session === undefined || (Boolean(userId) && !profile && profileLoading);

  return (
    <AuthContext.Provider
      value={{ session, user: profile, isAdmin: profile?.role === 'admin', loading, login, register, logout, refreshProfile: loadProfile, setProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
