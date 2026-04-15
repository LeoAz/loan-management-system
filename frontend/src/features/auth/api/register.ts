import { client } from '@/api/client';
import { useMutation } from '@tanstack/react-query';
import type { RegisterCredentials, AuthResponse } from '../types';

export const register = async (data: RegisterCredentials): Promise<AuthResponse> => {
  const response = await client.post('/auth/signup', {
    user: data,
  });
  
  const token = response.headers['authorization']?.split(' ')[1];

  return {
    data: response.data.data,
    token,
  };
};

export const useRegister = () => {
    return useMutation({
        mutationFn: register,
    });
};
