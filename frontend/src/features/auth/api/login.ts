import { client } from '@/api/client';
import { useMutation } from '@tanstack/react-query';
import type { LoginCredentials, AuthResponse } from '../types';

export const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
  const payload = {
    user: {
      login: credentials.email,
      password: credentials.password,
      country_code: credentials.country_code,
    },
  };

  const response = await client.post('/auth/login', payload);
  
  const token = response.headers['authorization']?.split(' ')[1];
  
  return {
    data: response.data.data, 
    token, 
  };
};

export const useLogin = () => {
  return useMutation({
    mutationFn: login,
  });
};
