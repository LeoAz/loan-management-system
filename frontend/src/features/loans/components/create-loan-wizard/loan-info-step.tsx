import { useFormContext, Controller } from 'react-hook-form';
import { Briefcase, User } from 'lucide-react';
import { TextField, SelectField, DateField, NumberField, FormSection, FormRow } from '@/components/ui/form-fields';
import { Input } from '@/components/ui/input';
import { ID_TYPES } from '../../constants/id-types';
import type { LoanFolderInput } from '../../schema';
import type { Country, LoanType } from '../../types';

type LoanInfoStepProps = {
  countries: Country[];
  loanTypes: LoanType[];
};

export function LoanInfoStep({ countries, loanTypes }: LoanInfoStepProps) {
  const {
    control,
    formState: { errors },
    watch,
  } = useFormContext<LoanFolderInput>();

  const loanTypeOptions = loanTypes.map((type) => ({
    value: String(type.id),
    label: type.name,
    description: `${type.monthly_rate}% / ${type.duration_months} mois`,
  }));

  const idTypeOptions = ID_TYPES.map((opt) => ({
    value: opt.value,
    label: opt.label,
  }));

  const selectedCountryId = watch('country_id');
  const selectedCountry = countries.find((c) => String(c.id) === String(selectedCountryId));

  return (
    <div className="space-y-10">
      <FormSection title="Informations du Prêt" icon={<Briefcase className="h-5 w-5 text-primary" />}>
        <FormRow>
          <SelectField
            control={control}
            name="loan_type_id"
            label="Type de Prêt"
            placeholder="Sélectionnez un type"
            options={loanTypeOptions}
            error={errors.loan_type_id?.message}
            required
          />

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Pays</label>
            <Controller
              control={control}
              name="country_id"
              render={({ field }) => {
                const displayValue = selectedCountry?.name || 
                  (countries.length === 0 
                    ? 'Chargement des données...' 
                    : field.value 
                      ? 'Pays non trouvé' 
                      : 'Chargement du pays...');
                return (
                  <Input
                    value={displayValue}
                    disabled
                    className="bg-muted cursor-not-allowed"
                  />
                );
              }}
            />
            <p className="text-xs text-muted-foreground">Le pays est déterminé par votre profil.</p>
            {errors.country_id?.message && (
              <p className="text-xs text-destructive">{errors.country_id.message}</p>
            )}
          </div>

          <NumberField
            control={control}
            name="amount_requested"
            label="Montant sollicité"
            placeholder="Ex: 500000"
            error={errors.amount_requested?.message}
            required
          />
        </FormRow>
      </FormSection>

      <FormSection
        title="Informations de l'Emprunteur"
        icon={<User className="h-5 w-5 text-primary" />}
      >
        <FormRow>
          <TextField
            control={control}
            name="applicant.first_name"
            label="Prénom"
            placeholder="Jean"
            error={errors.applicant?.first_name?.message}
            required
          />
          <TextField
            control={control}
            name="applicant.last_name"
            label="Nom"
            placeholder="Dupont"
            error={errors.applicant?.last_name?.message}
            required
          />
          <TextField
            control={control}
            name="applicant.email"
            label="Email"
            type="email"
            placeholder="jean.dupont@email.com"
            error={errors.applicant?.email?.message}
            required
          />
          <TextField
            control={control}
            name="applicant.phone"
            label="Téléphone"
            placeholder="+221 77 000 00 00"
            error={errors.applicant?.phone?.message}
            required
          />
          <DateField
            control={control}
            name="applicant.birth_date"
            label="Date de naissance"
            error={errors.applicant?.birth_date?.message}
            required
          />
          <TextField
            control={control}
            name="applicant.address"
            label="Adresse"
            placeholder="Rue 123, Villa 4"
            error={errors.applicant?.address?.message}
            required
          />
          <TextField
            control={control}
            name="applicant.city"
            label="Ville"
            placeholder="Dakar"
            error={errors.applicant?.city?.message}
            required
          />
          <SelectField
            control={control}
            name="applicant.id_type"
            label="Type de pièce d'identité"
            placeholder="Sélectionnez un type"
            options={idTypeOptions}
            error={errors.applicant?.id_type?.message}
            required
          />
          <TextField
            control={control}
            name="applicant.id_number"
            label="Numéro de pièce d'identité"
            placeholder="N° de pièce"
            error={errors.applicant?.id_number?.message}
            required
          />
          <TextField
            control={control}
            name="applicant.amplitude_account_number"
            label="Numéro de compte (Amplitude)"
            placeholder="Optionnel"
          />
        </FormRow>
      </FormSection>
    </div>
  );
}
