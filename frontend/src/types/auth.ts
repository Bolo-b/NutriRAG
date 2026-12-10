export type UserRole = 'patient' | 'nutritionist' | 'admin';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  is_active: boolean;
}

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  role: Exclude<UserRole, 'admin'>;
  consent: boolean;
}
