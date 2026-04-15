import { client } from '@/api/client';
import { useQuery } from '@tanstack/react-query';
import type { User } from '../types';

export const getMe = async (): Promise<User> => {
  const response = await client.get('/auth/me'); 
  return response.data;
};

export const useGetMe = () => {
  return useQuery({
    queryKey: ['me'],
    queryFn: getMe,
    retry: false,
  });
};
