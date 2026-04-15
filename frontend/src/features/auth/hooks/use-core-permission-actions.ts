import { useMutation, useQueryClient } from '@tanstack/react-query';
import { loanService } from '@/features/loans/api/loan-service';
import { toast } from 'sonner';
import type { PermissionAttributes } from '@/features/loans/types';

interface ApiError {
  response?: {
    data?: {
      errors?: string[];
    };
  };
}

export const useCorePermissionActions = () => {
  const queryClient = useQueryClient();

  const createPermissionMutation = useMutation({
    mutationFn: (permissionData: Partial<PermissionAttributes>) =>
      loanService.createPermission(permissionData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['core_permissions'] });
      toast.success('Permission Core créée avec succès');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || "Erreur lors de la création de la permission core";
      toast.error(message);
    },
  });

  const updatePermissionMutation = useMutation({
    mutationFn: ({ id, permissionData }: { id: string; permissionData: Partial<PermissionAttributes> }) =>
      loanService.updatePermission(id, permissionData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['core_permissions'] });
      toast.success('Permission Core mise à jour avec succès');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || "Erreur lors de la mise à jour de la permission core";
      toast.error(message);
    },
  });

  const deletePermissionMutation = useMutation({
    mutationFn: (id: string) => loanService.deletePermission(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['core_permissions'] });
      toast.success('Permission Core supprimée avec succès');
    },
    onError: () => {
      toast.error("Erreur lors de la suppression de la permission core");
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
