import { useForm, Controller } from 'react-hook-form';
import { format, parseISO } from 'date-fns';
import { 
  Field, 
  FieldLabel, 
  FieldError 
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DatePicker } from '@/components/ui/datepicker';
import { FileUploadManager } from './file-upload-manager';
import { loanService } from '../api/loan-service';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import type { LoanFolder, RepaymentPlan } from '../types';

interface RepaymentFormProps {
  loanFolder: LoanFolder;
  repaymentPlan?: RepaymentPlan;
  onSuccess?: () => void;
  onCancel?: () => void;
}

type RepaymentFormData = {
  amount: number;
  payment_date: string;
  payment_method: string;
  reference_number: string;
  notes: string;
  files: File[];
};

export function RepaymentForm({ loanFolder, repaymentPlan, onSuccess, onCancel }: RepaymentFormProps) {
  const queryClient = useQueryClient();
  
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    setValue,
    watch,
    control
  } = useForm<RepaymentFormData>({
    mode: 'onChange',
    defaultValues: {
      amount: repaymentPlan?.total_amount || 0,
      payment_date: format(new Date(), 'yyyy-MM-dd'),
      payment_method: 'virement',
      reference_number: '',
      notes: repaymentPlan ? `Paiement échéance n°${repaymentPlan.installment_number}` : '',
      files: []
    }
  });

  const mutation = useMutation({
    mutationFn: (data: RepaymentFormData) => {
      const payload = {
        amount: data.amount,
        payment_date: data.payment_date,
        payment_method: data.payment_method,
        reference_number: data.reference_number,
        notes: data.notes,
        file: data.files?.[0]
      };
      return loanService.createRepayment(loanFolder.id, payload);
    },
    onSuccess: () => {
      toast.success('Paiement enregistré avec succès');
      queryClient.invalidateQueries({ queryKey: ['repayments'] });
      queryClient.invalidateQueries({ queryKey: ['repayment_plans'] });
      queryClient.invalidateQueries({ queryKey: ['loan_folders'] });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { error?: string } } };
      const message = err.response?.data?.error || 'Une erreur est survenue lors de l\'enregistrement';
      toast.error(message);
    }
  });

  const onSubmit = (data: RepaymentFormData) => {
    mutation.mutate(data);
  };

  const paymentMethod = watch('payment_method');

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4 px-6">
      <div className="bg-muted/30 p-3 rounded-lg border text-sm space-y-1 mb-4">
        <p><span className="font-semibold">Dossier :</span> {loanFolder.folder_number}</p>
        <p><span className="font-semibold">Bénéficiaire :</span> {loanFolder.applicant.last_name} {loanFolder.applicant.first_name}</p>
        {repaymentPlan && (
          <p><span className="font-semibold">Échéance :</span> n°{repaymentPlan.installment_number} du {format(new Date(repaymentPlan.due_date), 'dd/MM/yyyy')}</p>
        )}
      </div>

      <Field invalid={!!errors.amount}>
        <FieldLabel>Montant du paiement (XAF)</FieldLabel>
        <Input 
          type="number" 
          step="1"
          {...register('amount', { 
            required: 'Le montant est requis',
            min: { value: 1, message: 'Le montant doit être supérieur à 0' },
            validate: (val) => {
              if (repaymentPlan && val < repaymentPlan.total_amount) {
                return `Paiement partiel non autorisé. Le montant minimum est de ${new Intl.NumberFormat('fr-FR').format(repaymentPlan.total_amount)} FCFA`;
              }
              return true;
            },
            valueAsNumber: true
          })}
        />
        {errors.amount && <FieldError>{errors.amount.message}</FieldError>}
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field invalid={!!errors.payment_date}>
          <FieldLabel>Date du paiement</FieldLabel>
          <Controller
            control={control}
            name="payment_date"
            rules={{ required: 'La date est requise' }}
            render={({ field }) => (
              <DatePicker
                date={field.value ? parseISO(field.value) : undefined}
                setDate={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
              />
            )}
          />
          {errors.payment_date && <FieldError>{errors.payment_date.message}</FieldError>}
        </Field>

        <Field invalid={!!errors.payment_method}>
          <FieldLabel>Mode de paiement</FieldLabel>
          <Select 
            value={paymentMethod} 
            onValueChange={(val) => setValue('payment_method', val)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Choisir un mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="virement">Virement</SelectItem>
              <SelectItem value="especes">Espèces</SelectItem>
              <SelectItem value="cheque">Chèque</SelectItem>
              <SelectItem value="mobile_money">Mobile Money</SelectItem>
              <SelectItem value="prelevement">Prélèvement</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field invalid={!!errors.reference_number}>
        <FieldLabel>Référence (n° de reçu, transaction...)</FieldLabel>
        <Input 
          {...register('reference_number')}
          placeholder="Ex: TR-12345678"
        />
      </Field>

      <Field invalid={!!errors.notes}>
        <FieldLabel>Notes / Commentaires</FieldLabel>
        <Textarea 
          {...register('notes')}
          placeholder="Informations complémentaires sur le paiement"
          rows={3}
        />
      </Field>

      <Field invalid={!!errors.files}>
        <FieldLabel>Preuve de paiement</FieldLabel>
        <Controller
          control={control}
          name="files"
          rules={{ 
            validate: (value) => (value && value.length > 0) || 'La preuve de paiement est obligatoire' 
          }}
          render={({ field }) => (
            <FileUploadManager
              value={field.value}
              onChange={field.onChange}
              maxFiles={1}
            />
          )}
        />
        {errors.files && <FieldError>{errors.files.message}</FieldError>}
      </Field>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={mutation.isPending}>
          Annuler
        </Button>
        <Button type="submit" disabled={mutation.isPending || !isValid}>
          {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Enregistrer le paiement
        </Button>
      </div>
    </form>
  );
}
