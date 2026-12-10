import { createContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { Profile, SignUpInput } from '../../types/auth';

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  profileError: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (input: SignUpInput) => Promise<string | null>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<string | null>;
  updatePassword: (password: string) => Promise<string | null>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
