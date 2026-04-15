import { memo, useMemo } from 'react';
import { Link } from '@tanstack/react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Pencil, 
  Trash2, 
  Calendar, 
  User, 
  Briefcase, 
  Globe, 
  Clock, 
  Banknote, 
  CheckCircle2, 
  MoreHorizontal, 
  Check, 
  X,
  FileCheck,
  AlertCircle 
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LoanFolder } from '../types';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useQuery } from '@tanstack/react-query';
import { loanService } from '../api/loan-service';
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem 
} from '@/components/ui/dropdown-menu';
import { formatNumber, formatDate } from '../utils/format';
import { getStatusConfig, REPAYMENT_STATUS_LABELS } from '../utils/status-config';
import { checkLoanCompleteness } from './loan-details/utils';

interface LoanCardProps {
  folder: LoanFolder;
  onEdit: (id: string, folder: LoanFolder) => void;
  onDelete: (id: string) => void;
  onValidate: (id: string) => Promise<void>;
  onReject: (id: string) => Promise<void>;
}

const LoanCardInternal = ({ 
  folder, 
  onEdit, 
  onDelete,
  onValidate,
  onReject,
}: LoanCardProps) => {
  const { role } = useAuth();
  const isSuperAdmin = (role ?? '').toLowerCase() === 'super_admin';
  const statusConfig = getStatusConfig(folder.status);
  const currency = folder.country?.currency || 'XOF';
  const isFinancialInfoVisible = folder.status === 'validated' || folder.status === 'closed';

  const canEdit = isSuperAdmin || !['validated', 'rejected'].includes(folder.status);

  const { data: documents } = useQuery({
    queryKey: ['loan_folder_documents', folder.id],
    queryFn: () => loanService.getLoanFolderDocuments(folder.id),
    staleTime: 30000,
  });

  const { isComplete, showCompletenessBadge } = useMemo(() => {
    const completeness = checkLoanCompleteness(folder, documents || []);
    return {
      isComplete: completeness.missingFields.length === 0 && completeness.missingDocs.length === 0,
      showCompletenessBadge: !['validated', 'closed', 'terminated'].includes(folder.status)
    };
  }, [folder, documents]);

  return (
    <div className="group relative bg-white hover:bg-gray-50 transition-colors">
      <div className="flex flex-col md:flex-row">
        <div className={cn(
          'w-full md:w-1 h-1 md:h-auto shrink-0',
          statusConfig.bar
        )} />

        <div className="relative flex-1 p-6">
          <Link 
            to="/gestion-dossiers/$id" 
            params={{ id: folder.id }} 
            className="absolute inset-0 z-0"
            aria-label={`Voir les détails du dossier ${folder.folder_number}`}
          />
          
          <div className="relative z-10 pointer-events-none">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
              <div className="flex-1 space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className={cn('w-2 h-2 rounded-full', statusConfig.dot)} />
                    <span className="font-bold text-xl tracking-tight text-gray-900">
                      {folder.folder_number}
                    </span>
                  </div>
                  <Badge className={cn('font-medium border transition-colors', statusConfig.badge)}>
                    {statusConfig.label}
                  </Badge>
                  {showCompletenessBadge && (
                    <Badge 
                      variant="outline" 
                      className={cn(
                        'font-medium border transition-colors flex items-center gap-1.5',
                        isComplete 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                      )}
                    >
                      {isComplete ? (
                        <>
                          <FileCheck className="w-3.5 h-3.5" />
                          Complet
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3.5 h-3.5" />
                          Incomplet
                        </>
                      )}
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                  <InfoField 
                    icon={User}
                    label="Demandeur"
                    value={`${folder.applicant.first_name} ${folder.applicant.last_name}`}
                    subtext={[folder.applicant.email, folder.applicant.phone].filter(Boolean).join(' · ')}
                  />
                  <InfoField 
                    icon={Briefcase}
                    label="Type de prêt"
                    value={folder.loan_type.name}
                  />
                  <InfoField 
                    icon={Globe}
                    label="Pays"
                    value={folder.country.name}
                  />
                  <InfoField 
                    icon={Calendar}
                    label="Date de création"
                    value={formatDate(folder.created_at)}
                    mono
                  />
                </div>

                {isFinancialInfoVisible && <FinancialInfo folder={folder} currency={currency} />}
              </div>

              <div className="flex flex-col items-end gap-3 shrink-0 lg:w-48">
                <div className="text-right border border-gray-200 p-4 bg-gray-50 w-full">
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                    Montant sollicité
                  </p>
                  <p className="text-2xl font-bold text-gray-900 tabular-nums">
                    {formatNumber(folder.amount_requested)} <span className="text-sm font-medium text-gray-600">{currency}</span>
                  </p>
                </div>

                <div className="flex gap-2 pointer-events-auto">
                  {folder.status === 'submitted' && (
                    <ActionDropdown 
                      onValidate={() => onValidate(folder.id)}
                      onReject={() => onReject(folder.id)}
                    />
                  )}
                  {canEdit && (
                    <>
                      <ActionButton 
                        icon={Pencil}
                        label="Modifier"
                        onClick={() => onEdit(folder.id, folder)}
                      />
                      <ActionButton 
                        icon={Trash2}
                        label="Supprimer"
                        onClick={() => onDelete(folder.id)}
                        destructive
                      />
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="h-px bg-gray-200 my-5" />

            <FooterInfo folder={folder} isFinancialInfoVisible={isFinancialInfoVisible} />
          </div>
        </div>
      </div>
    </div>
  );
};

// Sub-components
const InfoField = memo<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  subtext?: string;
  mono?: boolean;
}>(({ icon: Icon, label, value, subtext, mono }) => (
  <div className="flex items-start gap-3">
    <div className="mt-0.5 p-2 border border-gray-200">
      <Icon className="size-4 text-gray-600" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-xs font-medium text-gray-500 mb-0.5">{label}</p>
      <p className={cn(
        "text-sm font-semibold text-gray-900 truncate",
        mono && "font-mono tabular-nums"
      )}>
        {value}
      </p>
      {subtext && (
        <p className="text-xs text-gray-500 truncate mt-0.5">{subtext}</p>
      )}
    </div>
  </div>
));
InfoField.displayName = 'InfoField';

const FinancialInfo = memo<{ folder: LoanFolder; currency: string }>(({ folder, currency }) => (
  <>
    <div className="h-px bg-gray-200" />
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
      <InfoField 
        icon={Clock}
        label="Durée"
        value={`${folder.applied_duration_months || folder.loan_type.duration_months} mois`}
      />
      <InfoField 
        icon={CheckCircle2}
        label="Remboursé"
        value={`${formatNumber(folder.total_paid || 0)} ${currency}`}
      />
      <InfoField 
        icon={Banknote}
        label="Restant"
        value={`${formatNumber(folder.remaining_balance || 0)} ${currency}`}
      />
      <InfoField 
        icon={Calendar}
        label="Prochaine échéance"
        value={formatDate(folder.next_due_date)}
        mono
      />
    </div>
  </>
));
FinancialInfo.displayName = 'FinancialInfo';

const FooterInfo = memo<{ folder: LoanFolder; isFinancialInfoVisible: boolean }>(({ 
  folder, 
  isFinancialInfoVisible 
}) => (
  <div className="flex flex-col gap-3">
    <div className="flex items-center justify-between text-xs">
      <div className="flex flex-wrap gap-3 items-center">
        {folder.guarantor && (
          <div className="flex items-center gap-1.5 text-gray-600">
            <span className="font-medium">Garant:</span>
            <span className="font-semibold text-gray-900">
              {folder.guarantor.first_name} {folder.guarantor.last_name}
            </span>
          </div>
        )}
        {isFinancialInfoVisible && folder.repayment_status && (
          <Badge variant="outline" className="font-medium border-purple-200 bg-purple-50 text-purple-700">
            {REPAYMENT_STATUS_LABELS[folder.repayment_status] || folder.repayment_status}
          </Badge>
        )}
      </div>
      <div className="text-gray-500">
        {folder.created_by ? (
          <span>
            Créé par <span className="font-semibold text-gray-700">
              {folder.created_by.first_name} {folder.created_by.last_name}
            </span>
          </span>
        ) : (
          <span>
            Créé le <span className="font-mono tabular-nums font-semibold">
              {formatDate(folder.created_at)}
            </span>
          </span>
        )}
      </div>
    </div>

    <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-gray-500 pt-2 border-t border-gray-100">
      {folder.submitted_by && (
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
          Soumis par <span className="font-medium text-gray-700">
            {folder.submitted_by.first_name} {folder.submitted_by.last_name}
          </span>
        </span>
      )}
      {folder.validated_by && (
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          Validé par <span className="font-medium text-emerald-700">
            {folder.validated_by.first_name} {folder.validated_by.last_name}
          </span>
        </span>
      )}
      {folder.rejected_by && (
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
          Rejeté par <span className="font-medium text-red-700">
            {folder.rejected_by.first_name} {folder.rejected_by.last_name}
          </span>
        </span>
      )}
    </div>
  </div>
));
FooterInfo.displayName = 'FooterInfo';

const ActionDropdown = memo<{ 
  onValidate: () => void; 
  onReject: () => void;
}>(({ onValidate, onReject }) => (
  <DropdownMenu>
    <DropdownMenuTrigger render={
      <Button variant="outline" size="icon" className="h-8 w-8 border-gray-300 hover:bg-gray-50">
        <MoreHorizontal className="h-4 w-4" />
      </Button>
    } />
    <DropdownMenuContent align="end" className="w-48">
      <DropdownMenuItem 
        className="text-emerald-600 focus:text-emerald-600 focus:bg-emerald-50 cursor-pointer"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onValidate();
        }}
      >
        <Check className="mr-2 h-4 w-4" />
        <span>Valider le dossier</span>
      </DropdownMenuItem>
      <DropdownMenuItem 
        className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onReject();
        }}
      >
        <X className="mr-2 h-4 w-4" />
        <span>Rejeter le dossier</span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
));
ActionDropdown.displayName = 'ActionDropdown';

const ActionButton = memo<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  destructive?: boolean;
}>(({ icon: Icon, label, onClick, destructive }) => (
  <Button 
    variant="outline" 
    size="icon"
    className={cn(
      "h-8 w-8 border-gray-300 hover:bg-gray-50",
      destructive && "hover:bg-red-50 hover:text-red-600 hover:border-red-300"
    )}
    onClick={(e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick();
    }}
    aria-label={label}
  >
    <Icon className="h-4 w-4" />
  </Button>
));
ActionButton.displayName = 'ActionButton';

export const LoanCard = memo(LoanCardInternal);
