import React from 'react';
import { AlertCircle, FileWarning, CheckCircle2, Info } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { getDocumentLabel, checkLoanCompleteness } from './utils';
import type { LoanFolder } from '../../types';

interface Document {
  id: string;
  attributes: {
    filename: string;
    category: string;
  };
}

interface LoanValidationAlertProps {
  folder: LoanFolder;
  attachedDocs: Document[];
}

export const LoanValidationAlert: React.FC<LoanValidationAlertProps> = ({ folder, attachedDocs }) => {
  // Only show for non-validated/non-closed folders
  if (folder.status === 'validated' || folder.status === 'closed' || folder.status === 'terminated') {
    return null;
  }

  const { missingFields, missingDocs } = checkLoanCompleteness(folder, attachedDocs);
  
  const hasIssues = missingFields.length > 0 || missingDocs.length > 0;

  if (!hasIssues) {
    if (folder.status === 'submitted') {
      return (
        <Alert variant="default" className="bg-emerald-50 border-emerald-200 text-emerald-800 mb-6">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <AlertTitle className="font-semibold">Dossier complet</AlertTitle>
          <AlertDescription className="text-emerald-700/90">
            Toutes les informations et documents requis ont été fournis. Le dossier est prêt pour validation.
          </AlertDescription>
        </Alert>
      );
    }
    return null;
  }

  return (
    <div className="space-y-4 mb-6">
      {missingFields.length > 0 && (
        <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-800">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertTitle className="font-semibold">Informations manquantes</AlertTitle>
          <AlertDescription className="mt-2">
            <ul className="list-disc list-inside grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1 text-red-700/90">
              {missingFields.map((field, i) => (
                <li key={i} className="text-sm">{field}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {missingDocs.length > 0 && (
        <Alert variant="warning" className="bg-amber-50 border-amber-200 text-amber-800">
          <FileWarning className="h-4 w-4 text-amber-600" />
          <AlertTitle className="font-semibold">Documents joints manquants</AlertTitle>
          <AlertDescription className="mt-2">
            <p className="text-sm mb-2 text-amber-700/90 font-medium">Les documents suivants sont obligatoires pour la validation :</p>
            <ul className="list-disc list-inside grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1 text-amber-700/90">
              {missingDocs.map((cat, i) => (
                <li key={i} className="text-sm">{getDocumentLabel(cat)}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      
      {folder.status === 'submitted' && (
        <Alert className="bg-blue-50 border-blue-200 text-blue-800">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-sm text-blue-700/90">
            Veuillez compléter les informations et documents manquants avant de procéder à la validation du dossier.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};
