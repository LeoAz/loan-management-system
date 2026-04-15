import { useMutation, useQueryClient } from '@tanstack/react-query';
import { roleService } from '@/api/roles';
import { toast } from 'sonner';

interface ApiError {
  response?: {
    data?: {
      errors?: string[];
    };
  };
}

export const useRoleActions = () => {
  const queryClient = useQueryClient();

  const createRoleMutation = useMutation({
    mutationFn: (roleData: { name: string; permission_ids?: string[] }) =>
      roleService.createRole(roleData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      toast.success('Rôle créé avec succès');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || "Erreur lors de la création du rôle";
      toast.error(message);
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, roleData }: { id: string; roleData: { name: string; permission_ids?: string[] } }) =>
      roleService.updateRole(id, roleData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      toast.success('Rôle mis à jour avec succès');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || "Erreur lors de la mise à jour du rôle";
      toast.error(message);
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: (id: string) => roleService.deleteRole(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      toast.success('Rôle supprimé avec succès');
    },
    onError: () => {
      toast.error("Erreur lors de la suppression du rôle");
    },
  });

  return {
    createRole: createRoleMutation.mutateAsync,
    isCreating: createRoleMutation.isPending,
    updateRole: updateRoleMutation.mutateAsync,
    isUpdating: updateRoleMutation.isPending,
    deleteRole: deleteRoleMutation.mutateAsync,
    isDeleting: deleteRoleMutation.isPending,
  };
};
