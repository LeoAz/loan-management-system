import { client } from './client';
import type { User } from '@/features/auth/types';
import type { ApiResponse } from '@/types/user';

export const userService = {
  getUsers: async (params?: { page?: number; per_page?: number; query?: string }) => {
    const response = await client.get<ApiResponse<{ id: string; attributes: User }>>('/admin/users', { params });
    return response.data;
  },

  createUser: async (userData: Partial<User>) => {
    const response = await client.post('/admin/users', { user: userData });
    return response.data;
  },

  updateUser: async (id: string, userData: Partial<User>) => {
    const response = await client.patch(`/admin/users/${id}`, { user: userData });
    return response.data;
  },

  deleteUser: async (id: string) => {
    const response = await client.delete(`/admin/users/${id}`);
    return response.data;
  },
};
