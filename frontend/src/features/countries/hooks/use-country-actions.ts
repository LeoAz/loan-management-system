import { useMutation, useQueryClient } from '@tanstack/react-query';
import { countryService } from '@/api/countries';
import type { Country } from '@/features/countries/types';
import { toast } from 'sonner';

interface ApiError {
  response?: {
    data?: {
      errors?: string[];
    };
  };
}

export const useCountryActions = () => {
  const queryClient = useQueryClient();

  const createCountryMutation = useMutation({
    mutationFn: (countryData: Partial<Country>) => countryService.createCountry(countryData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['countries'] });
      toast.success('Pays créé avec succès');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || "Erreur lors de la création du pays";
      toast.error(message);
    },
  });

  const updateCountryMutation = useMutation({
    mutationFn: ({ id, countryData }: { id: string; countryData: Partial<Country> }) =>
      countryService.updateCountry(id, countryData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['countries'] });
      toast.success('Pays mis à jour avec succès');
    },
    onError: (error: ApiError) => {
      const message = error.response?.data?.errors?.join(', ') || "Erreur lors de la mise à jour du pays";
      toast.error(message);
    },
  });

  const deleteCountryMutation = useMutation({
    mutationFn: (id: string) => countryService.deleteCountry(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['countries'] });
      toast.success('Pays supprimé avec succès');
    },
    onError: () => {
      toast.error("Erreur lors de la suppression du pays");
    },
  });

  return {
    createCountry: createCountryMutation.mutateAsync,
    isCreating: createCountryMutation.isPending,
    updateCountry: updateCountryMutation.mutateAsync,
    isUpdating: updateCountryMutation.isPending,
    deleteCountry: deleteCountryMutation.mutateAsync,
    isDeleting: deleteCountryMutation.isPending,
  };
};
