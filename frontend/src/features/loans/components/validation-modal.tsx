import React from 'react';
import { 
  Dialog, 
  DialogPopup, 
  DialogHeader, 
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle2, XCircle, AlertCircle, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { 
  REQUIRED_DOCUMENTS_FOR_VALIDATION,
  getDocumentLabel 
} from './loan-details/utils';

interface DocumentStatus {
  category: string;
  label: string;
  isPresent: boolean;
}

interface ValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onValidate: () => void;
  attachedDocs: Array<{ id: string; attributes: { category: string } }>;
  isValidationPending: boolean;
}

export const ValidationModal: React.FC<ValidationModalProps> = ({
  isOpen,
  onClose,
  onValidate,
  attachedDocs,
  isValidationPending
}) => {
  const uploadedCategories = attachedDocs.map(doc => doc.attributes.category);
  
  const documentsStatus: DocumentStatus[] = REQUIRED_DOCUMENTS_FOR_VALIDATION.map(
    category => ({
      category,
      label: getDocumentLabel(category),
      isPresent: uploadedCategories.includes(category)
    })
  );

  const missingDocuments = documentsStatus.filter(doc => !doc.isPresent);
  const presentDocuments = documentsStatus.filter(doc => doc.isPresent);
  const canValidate = missingDocuments.length === 0;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogPopup className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Validation du dossier
          </DialogTitle>
          <DialogDescription>
            Vérifiez que tous les documents obligatoires ont été fournis avant de valider le dossier.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 py-4 space-y-4">
          {!canValidate && (
            <div className="flex items-start gap-3 p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <AlertCircle className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-orange-900 text-sm">
                  Documents manquants ({missingDocuments.length})
                </p>
                <p className="text-xs text-orange-700 mt-1">
                  Le dossier ne peut pas être validé tant que tous les documents obligatoires ne sont pas fournis.
                </p>
              </div>
            </div>
          )}

          {canValidate && (
            <div className="flex items-start gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-emerald-900 text-sm">
                  Dossier complet
                </p>
                <p className="text-xs text-emerald-700 mt-1">
                  Tous les documents obligatoires ont été fournis. Vous pouvez valider le dossier.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="font-semibold text-sm text-gray-900">
              Liste des documents obligatoires ({presentDocuments.length}/{documentsStatus.length})
            </h4>
            
            <div className="border rounded-lg overflow-hidden">
              <div className="divide-y divide-gray-100">
                {documentsStatus.map((doc) => (
                  <div
                    key={doc.category}
                    className={cn(
                      "flex items-center justify-between p-3 transition-colors",
                      doc.isPresent ? "bg-white" : "bg-red-50/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {doc.isPresent ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                      )}
                      <span className={cn(
                        "text-sm",
                        doc.isPresent ? "text-gray-900" : "text-gray-600"
                      )}>
                        {doc.label}
                      </span>
                    </div>
                    <span className={cn(
                      "text-xs font-medium px-2 py-1 rounded",
                      doc.isPresent 
                        ? "bg-emerald-100 text-emerald-700" 
                        : "bg-red-100 text-red-700"
                    )}>
                      {doc.isPresent ? "Fourni" : "Manquant"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {!canValidate && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs text-blue-800">
                💡 <span className="font-medium">Astuce :</span> Ajoutez les documents manquants dans l'onglet "Documents" avant de valider le dossier.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={isValidationPending}>Annuler</Button>} />
          <Button 
            onClick={onValidate}
            disabled={!canValidate || isValidationPending}
            className="gap-2"
          >
            {isValidationPending ? (
              <>
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Validation en cours...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Valider le dossier
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
};
