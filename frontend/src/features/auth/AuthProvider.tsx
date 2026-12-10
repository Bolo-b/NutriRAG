import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../../services/supabaseClient';
import type { Profile, SignUpInput } from '../../types/auth';
import { MENSAJE_SIN_CONFIGURACION, traducirErrorAuth } from '../../utils/authErrors';
import { AuthContext, type AuthContextValue } from './authContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!supabase || !userId) {
      setProfile(null);
      setProfileError(false);
      return;
    }

    let cancelled = false;

    supabase
      .from('profiles')
      .select('id, role, full_name, is_active')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return;
        setProfile(error ? null : (data as Profile));
        setProfileError(Boolean(error));
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return MENSAJE_SIN_CONFIGURACION;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? traducirErrorAuth(error.message) : null;
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    if (!supabase) return MENSAJE_SIN_CONFIGURACION;
    const { error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          role: input.role,
          consent: input.consent ? 'true' : 'false',
        },
        emailRedirectTo: `${window.location.origin}/inicio-sesion`,
      },
    });
    return error ? traducirErrorAuth(error.message) : null;
  }, []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabase) return MENSAJE_SIN_CONFIGURACION;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/restablecer-contrasena`,
    });
    return error ? traducirErrorAuth(error.message) : null;
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    if (!supabase) return MENSAJE_SIN_CONFIGURACION;
    const { error } = await supabase.auth.updateUser({ password });
    return error ? traducirErrorAuth(error.message) : null;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      profileError,
      loading,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
    }),
    [session, profile, profileError, loading, signIn, signUp, signOut, requestPasswordReset, updatePassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
