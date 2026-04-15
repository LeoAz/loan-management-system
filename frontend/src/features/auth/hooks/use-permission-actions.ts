import { useMutation, useQueryClient } from '@tanstack/react-query';
import { roleService } from '@/api/roles';
import { toast } from 'sonner';
import type { Permission } from '../types';

interface ApiError {
  response?: {
    data?: {
      errors?: string[];
    };
  };
}

export const usePermissionActions = () => {
  const queryClient = useQueryClient();

  const createPermissionMutation = useMutation({
    mutationFn: (permissionData: Partial<Permission>) =>
      roleService.createPermission(permissionData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth_permissions'] });
      toast.success('Permission créée avec succès');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || "Erreur lors de la création de la permission";
      toast.error(message);
    },
  });

  const updatePermissionMutation = useMutation({
    mutationFn: ({ id, permissionData }: { id: string; permissionData: Partial<Permission> }) =>
      roleService.updatePermission(id, permissionData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth_permissions'] });
      toast.success('Permission mise à jour avec succès');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || "Erreur lors de la mise à jour de la permission";
      toast.error(message);
    },
  });

  const deletePermissionMutation = useMutation({
    mutationFn: (id: string) => roleService.deletePermission(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth_permissions'] });
      toast.success('Permission supprimée avec succès');
    },
    onError: () => {
      toast.error("Erreur lors de la suppression de la permission");
    },
  });

  return {
    createPermission: createPermissionMutation.mutateAsync,
    isCreating: createPermissionMutation.isPending,
    updatePermission: updatePermissionMutation.mutateAsync,
    isUpdating: updatePermissionMutation.isPending,
    deletePermission: deletePermissionMutation.mutateAsync,
    isDeleting: deletePermissionMutation.isPending,
  };
};
