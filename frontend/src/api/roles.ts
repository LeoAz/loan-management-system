import { client } from './client';
import type { Role, Permission } from '@/features/auth/types';
import type { ApiResponse } from '@/types/user';

export const roleService = {
  getRoles: async () => {
    const response = await client.get<ApiResponse<{ id: string; attributes: Role }>>('/admin/roles');
    return response.data;
  },

  getPermissions: async () => {
    const response = await client.get<ApiResponse<{ id: string; attributes: Permission }>>('/admin/permissions');
    return response.data;
  },

  createPermission: async (permissionData: Partial<Permission>) => {
    const response = await client.post('/admin/permissions', { permission: permissionData });
    return response.data;
  },

  updatePermission: async (id: string, permissionData: Partial<Permission>) => {
    const response = await client.patch(`/admin/permissions/${id}`, { permission: permissionData });
    return response.data;
  },

  deletePermission: async (id: string) => {
    const response = await client.delete(`/admin/permissions/${id}`);
    return response.data;
  },

  createRole: async (roleData: { name: string; permission_ids?: string[] }) => {
    const response = await client.post('/admin/roles', {
      role: {
        name: roleData.name,
        permission_ids: roleData.permission_ids
      }
    });
    return response.data;
  },

  updateRole: async (id: string, roleData: { name: string; permission_ids?: string[] }) => {
    const response = await client.patch(`/admin/roles/${id}`, { 
      role: { 
        name: roleData.name,
        permission_ids: roleData.permission_ids 
      }
    });
    return response.data;
  },

  assignPermission: async (roleId: string, permissionId: string) => {
    const response = await client.post(`/admin/roles/${roleId}/assign_permission`, { permission_id: permissionId });
    return response.data;
  },

  removePermission: async (roleId: string, permissionId: string) => {
    const response = await client.delete(`/admin/roles/${roleId}/remove_permission`, { params: { permission_id: permissionId } });
    return response.data;
  },

  deleteRole: async (id: string) => {
    const response = await client.delete(`/admin/roles/${id}`);
    return response.data;
  },
};
