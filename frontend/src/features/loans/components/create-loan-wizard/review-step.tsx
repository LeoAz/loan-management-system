import { useFormContext } from 'react-hook-form';
import { Briefcase, User, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { formatCurrency } from '@/components/ui/form-fields';
import type { LoanFolderInput } from '../../schema';
import type { Country, LoanType, LoanFolder } from '../../types';

type ReviewStepProps = {
  countries: Country[];
  loanTypes: LoanType[];
  existingFolder?: LoanFolder | null;
};

function InfoRow({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="flex justify-between items-start py-2 border-b border-dashed last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-right max-w-[60%]">{value || '—'}</span>
    </div>
  );
}

function ReviewSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="font-semibold text-base uppercase tracking-wide text-foreground">{title}</h3>
      </div>
      <div className="bg-muted/20 rounded-lg p-4">{children}</div>
    </section>
  );
}

export function ReviewStep({ countries, loanTypes, existingFolder }: ReviewStepProps) {
  const { watch, formState: { isSubmitted, errors } } = useFormContext<LoanFolderInput>();

  const formData = watch();

  const loanTypeId = formData.loan_type_id;
  const countryId = formData.country_id;
  const amountRequested = formData.amount_requested;

  const selectedType = loanTypes.find((t) => String(t.id) === String(loanTypeId));
  const selectedCountry = countries.find((c) => String(c.id) === String(countryId));

  type Named = { name?: string };
  const findIncludedName = (type: 'loan_type' | 'country', idVal: string | undefined) => {
    if (!existingFolder || !idVal) return undefined;
    const inc = (existingFolder.included || []).find((i) => i.type === type && i.id === String(idVal));
    return (inc?.attributes as unknown as Named | undefined)?.name;
  };

  const displayTypeName =
    selectedType?.name ||
    existingFolder?.attributes?.loan_type?.name ||
    findIncludedName('loan_type', String(loanTypeId));
  const displayCountryName =
    selectedCountry?.name ||
    (existingFolder?.attributes as unknown as { country?: Named })?.country?.name ||
    findIncludedName('country', String(countryId));

  const allErrors: string[] = [];

  if (errors.loan_type_id?.message) allErrors.push(errors.loan_type_id.message);
  if (errors.country_id?.message) allErrors.push(errors.country_id.message);
  if (errors.amount_requested?.message) allErrors.push(errors.amount_requested.message);

  if (errors.applicant) {
    Object.entries(errors.applicant).forEach(([key, error]) => {
      if (error && 'message' in error && error.message) {
        allErrors.push(`Emprunteur - ${key}: ${error.message}`);
      }
    });
  }

  if (errors.guarantor) {
    Object.entries(errors.guarantor).forEach(([key, error]) => {
      if (error && 'message' in error && error.message) {
        allErrors.push(`Garant - ${key}: ${error.message}`);
      }
    });
  }

  return (
    <div className="space-y-8">
      <ReviewSection
        title="Informations du Dossier"
        icon={<Briefcase className="h-5 w-5 text-primary" />}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-1">
          <InfoRow label="Type de prêt" value={displayTypeName} />
          <InfoRow label="Pays" value={displayCountryName} />
          <InfoRow label="Montant sollicité" value={formatCurrency(amountRequested || 0)} />
        </div>
      </ReviewSection>

      <Separator />

      <ReviewSection
        title="Informations de l'Emprunteur"
        icon={<User className="h-5 w-5 text-primary" />}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1">
          <InfoRow
            label="Nom complet"
            value={`${formData.applicant.first_name} ${formData.applicant.last_name}`}
          />
          <InfoRow label="Email" value={formData.applicant.email} />
          <InfoRow label="Téléphone" value={formData.applicant.phone} />
          <InfoRow label="Date de naissance" value={formData.applicant.birth_date} />
          <InfoRow label="Adresse" value={formData.applicant.address} />
          <InfoRow label="Ville" value={formData.applicant.city} />
          <InfoRow
            label="Pièce d'identité"
            value={
              formData.applicant.id_type && formData.applicant.id_number
                ? `${formData.applicant.id_type} - ${formData.applicant.id_number}`
                : null
            }
          />
          <InfoRow label="N° Compte (Amplitude)" value={formData.applicant.amplitude_account_number} />
        </div>
      </ReviewSection>

      <Separator />

      <ReviewSection
        title="Informations du Garant"
        icon={<ShieldCheck className="h-5 w-5 text-primary" />}
      >
        {formData.guarantor?.first_name || formData.guarantor?.last_name ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1">
            <InfoRow
              label="Nom complet"
              value={`${formData.guarantor.first_name} ${formData.guarantor.last_name}`}
            />
            <InfoRow label="Email" value={formData.guarantor.email} />
            <InfoRow label="Téléphone" value={formData.guarantor.phone} />
            <InfoRow label="Date de naissance" value={formData.guarantor.birth_date} />
            <InfoRow label="Profession" value={formData.guarantor.profession} />
            <InfoRow label="Adresse" value={formData.guarantor.address} />
            <InfoRow label="Ville" value={formData.guarantor.city} />
            <InfoRow
              label="Pièce d'identité"
              value={
                formData.guarantor.id_type && formData.guarantor.id_number
                  ? `${formData.guarantor.id_type} - ${formData.guarantor.id_number}`
                  : null
              }
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground italic">Aucun garant renseigné</p>
        )}
      </ReviewSection>

      <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 p-4 rounded-lg flex gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-sm text-amber-800 dark:text-amber-200">
          Veuillez vérifier l'exactitude de toutes les informations ci-dessus. Une fois soumis, ces
          données seront utilisées pour l'analyse de votre dossier.
        </p>
      </div>

      {allErrors.length > 0 && isSubmitted && (
        <div className="bg-destructive/10 border border-destructive/30 p-4 rounded-lg">
          <div className="flex items-center gap-2 text-destructive font-semibold mb-2">
            <AlertTriangle className="h-4 w-4" />
            <span>Des erreurs sont présentes dans le formulaire</span>
          </div>
          <ul className="list-disc pl-4 text-sm text-destructive space-y-1">
            {allErrors.map((error, idx) => (
              <li key={idx}>{error}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
