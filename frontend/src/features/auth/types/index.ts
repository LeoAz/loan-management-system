export type RoleType = 'admin' | 'student' | 'manager';

export interface Permission {
  id: string;
  name: string;
  description?: string;
}

export interface Role {
  id: string;
  name: string;
  permissions?: Permission[];
}

export interface User {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  job_title: string | null;
  role: string | null;
  created_at: string;
  countries?: string[];
  permissions?: string[];
  is_discarded: boolean;
}

export interface AuthResponse {
  data: User;
  token?: string;
}

export interface LoginCredentials {
    email: string;
    password: string;
    country_code: string;
}

export interface RegisterCredentials {
    email: string;
    password: string;
    password_confirmation: string;
    first_name: string;
    last_name: string;
    username: string;
}
