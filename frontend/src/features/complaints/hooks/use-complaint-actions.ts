import { useMutation, useQueryClient } from '@tanstack/react-query';
import { complaintService } from '../api/complaint-service';
import type { ComplaintPayload } from '../types';
import { toast } from 'sonner';

interface ApiError {
  response?: {
    data?: {
      errors?: string[];
      error?: string;
    };
  };
}

export const useComplaintActions = () => {
  const queryClient = useQueryClient();

  const createComplaintMutation = useMutation({
    mutationFn: (data: ComplaintPayload) => complaintService.createComplaint(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
      toast.success('Demande de résiliation créée avec succès');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || error.response?.data?.error || 'Erreur lors de la création';
      toast.error(message);
    },
  });

  const updateComplaintMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ComplaintPayload> }) =>
      complaintService.updateComplaint(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
      toast.success('Demande mise à jour avec succès');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || error.response?.data?.error || 'Erreur lors de la mise à jour';
      toast.error(message);
    },
  });

  const deleteComplaintMutation = useMutation({
    mutationFn: (id: string) => complaintService.deleteComplaint(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
      toast.success('Demande supprimée avec succès');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || error.response?.data?.error || 'Erreur lors de la suppression';
      toast.error(message);
    },
  });

  const approveComplaintMutation = useMutation({
    mutationFn: ({ id, comment }: { id: string; comment: string }) =>
      complaintService.approveComplaint(id, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
      toast.success('Demande approuvée avec succès');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || error.response?.data?.error || "Erreur lors de l'approbation";
      toast.error(message);
    },
  });

  const rejectComplaintMutation = useMutation({
    mutationFn: ({ id, comment }: { id: string; comment: string }) =>
      complaintService.rejectComplaint(id, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
      toast.success('Demande rejetée');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || error.response?.data?.error || 'Erreur lors du rejet';
      toast.error(message);
    },
  });

  return {
    createComplaint: createComplaintMutation.mutateAsync,
    isCreating: createComplaintMutation.isPending,
    updateComplaint: updateComplaintMutation.mutateAsync,
    isUpdating: updateComplaintMutation.isPending,
    deleteComplaint: deleteComplaintMutation.mutateAsync,
    isDeleting: deleteComplaintMutation.isPending,
    approveComplaint: approveComplaintMutation.mutateAsync,
    isApproving: approveComplaintMutation.isPending,
    rejectComplaint: rejectComplaintMutation.mutateAsync,
    isRejecting: rejectComplaintMutation.isPending,
  };
};
