import { useMutation, useQueryClient } from '@tanstack/react-query';
import { loanService } from '../api/loan-service';
import { toast } from 'sonner';

export const useLoanFolderActions = (folderId: string) => {
  const queryClient = useQueryClient();

  const submitMutation = useMutation({
    mutationFn: () => loanService.submitLoanFolder(folderId),
    onSuccess: () => {
      toast.success('Dossier soumis avec succès');
      queryClient.invalidateQueries({ queryKey: ['loan_folder', folderId] });
      queryClient.invalidateQueries({ queryKey: ['loan_folders'] });
      queryClient.invalidateQueries({ queryKey: ['loan_folder_activities', folderId] });
    },
    onError: (error: unknown) => {
      const axiosError = error as { response?: { data?: { errors?: string[]; error?: string } } };
      const errorMsg = axiosError.response?.data?.errors?.join(', ') || axiosError.response?.data?.error || 'Erreur lors de la soumission';
      toast.error(errorMsg);
    },
  });

  const validateMutation = useMutation({
    mutationFn: () => loanService.validateLoanFolder(folderId),
    onSuccess: () => {
      toast.success('Dossier validé avec succès');
      queryClient.invalidateQueries({ queryKey: ['loan_folder', folderId] });
      queryClient.invalidateQueries({ queryKey: ['loan_folders'] });
    },
    onError: () => toast.error('Erreur lors de la validation'),
  });

  const rejectMutation = useMutation({
    mutationFn: (comment: string) => loanService.rejectLoanFolder(folderId, comment),
    onSuccess: () => {
      toast.success('Dossier rejeté');
      queryClient.invalidateQueries({ queryKey: ['loan_folder', folderId] });
      queryClient.invalidateQueries({ queryKey: ['loan_folders'] });
    },
    onError: () => toast.error('Erreur lors du rejet'),
  });

  const regeneratePlansMutation = useMutation({
    mutationFn: (payload: { start_date?: string }) => loanService.regenerateRepaymentPlans(folderId, payload),
    onSuccess: () => {
      toast.success("Échéancier régénéré");
      queryClient.invalidateQueries({ queryKey: ['repayment_plans', folderId] });
      queryClient.invalidateQueries({ queryKey: ['loan_folder', folderId] });
    },
    onError: () => toast.error("Échec du recalcul de l'échéancier"),
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: (docId: string) => loanService.deleteDocument(docId),
    onSuccess: () => {
      toast.success('Document supprimé');
      queryClient.invalidateQueries({ queryKey: ['loan_folder_documents', folderId] });
      queryClient.invalidateQueries({ queryKey: ['loan_folder_activities', folderId] });
    },
    onError: () => toast.error('Erreur lors de la suppression'),
  });

  return {
    submitMutation,
    validateMutation,
    rejectMutation,
    regeneratePlansMutation,
    deleteDocumentMutation,
  };
};
