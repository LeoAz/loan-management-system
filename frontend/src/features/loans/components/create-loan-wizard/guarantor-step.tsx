import { useFormContext } from 'react-hook-form';
import { ShieldCheck, Search } from 'lucide-react';
import { TextField, SelectField, DateField, FormSection, FormRow } from '@/components/ui/form-fields';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ID_TYPES } from '../../constants/id-types';
import type { LoanFolderInput } from '../../schema';

type GuarantorStepProps = {
  onSearchGuarantor: () => Promise<void>;
  isSearching: boolean;
};

export function GuarantorStep({ onSearchGuarantor, isSearching }: GuarantorStepProps) {
  const {
    control,
    formState: { errors },
    watch,
  } = useFormContext<LoanFolderInput>();

  const idTypeOptions = ID_TYPES.map((opt) => ({
    value: opt.value,
    label: opt.label,
  }));

  const lastName = watch('guarantor.last_name');
  const firstName = watch('guarantor.first_name');
  const idNumber = watch('guarantor.id_number');

  const canSearch = (lastName?.length ?? 0) >= 3 || (firstName?.length ?? 0) >= 3 || (idNumber?.length ?? 0) >= 3;

  return (
    <div className="space-y-8">
      <div className="bg-muted/40 rounded-xl p-5 border">
        <p className="text-sm text-muted-foreground mb-4">
          Recherchez un garant existant dans la base de données ou saisissez ses informations manuellement.
        </p>
        <FormRow columns={3}>
          <TextField
            control={control}
            name="guarantor.last_name"
            label="Nom"
            placeholder="Nom du garant..."
          />
          <TextField
            control={control}
            name="guarantor.first_name"
            label="Prénom"
            placeholder="Prénom du garant..."
          />
          <TextField
            control={control}
            name="guarantor.id_number"
            label="N° Pièce d'identité"
            placeholder="N° Pièce..."
          />
        </FormRow>
        <div className="flex justify-end mt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={onSearchGuarantor}
            disabled={isSearching || !canSearch}
            className="gap-2"
          >
            <Search className="h-4 w-4" />
            {isSearching ? 'Recherche...' : 'Rechercher le garant'}
          </Button>
        </div>
      </div>

      <Separator />

      <FormSection
        title="Détails du Garant"
        icon={<ShieldCheck className="h-5 w-5 text-primary" />}
      >
        <FormRow>
          <TextField
            control={control}
            name="guarantor.first_name"
            label="Prénom"
            placeholder="Prénom"
            error={errors.guarantor?.first_name?.message}
            required
          />
          <TextField
            control={control}
            name="guarantor.last_name"
            label="Nom"
            placeholder="Nom"
            error={errors.guarantor?.last_name?.message}
            required
          />
          <TextField
            control={control}
            name="guarantor.email"
            label="Email"
            type="email"
            placeholder="email@exemple.com"
            error={errors.guarantor?.email?.message}
            required
          />
          <TextField
            control={control}
            name="guarantor.phone"
            label="Téléphone"
            placeholder="Téléphone"
            error={errors.guarantor?.phone?.message}
            required
          />
          <DateField
            control={control}
            name="guarantor.birth_date"
            label="Date de naissance"
            error={errors.guarantor?.birth_date?.message}
          />
          <TextField
            control={control}
            name="guarantor.profession"
            label="Profession"
            placeholder="Profession"
          />
          <TextField
            control={control}
            name="guarantor.address"
            label="Adresse"
            placeholder="Adresse"
          />
          <TextField
            control={control}
            name="guarantor.city"
            label="Ville"
            placeholder="Ville"
          />
          <SelectField
            control={control}
            name="guarantor.id_type"
            label="Type de pièce d'identité"
            placeholder="Sélectionnez un type"
            options={idTypeOptions}
          />
          <TextField
            control={control}
            name="guarantor.id_number"
            label="Numéro de pièce d'identité"
            placeholder="N° de pièce"
          />
        </FormRow>
      </FormSection>
    </div>
  );
}
