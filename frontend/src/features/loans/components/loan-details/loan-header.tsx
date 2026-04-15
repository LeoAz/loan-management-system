import React, { useState } from 'react';
import { 
  Pencil, 
  CheckCircle2, 
  XCircle, 
  Send, 
  Calendar,
  FileCheck,
  FileWarning,
  MessageSquare,
  AlertCircle
} from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogTrigger,
  DialogPopup,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import { Textarea } from '@/components/ui/textarea';
import { parseISO, format } from 'date-fns';
import type { LoanFolder } from '../../types';
import { 
  REQUIRED_DOCUMENTS_FOR_VALIDATION, 
  getDocumentLabel,
  checkLoanCompleteness,
  statusConfig 
} from './utils';

interface LoanHeaderProps {
  folder: LoanFolder;
  isSuperAdmin: boolean;
  canRecalculate: boolean;
  submitMutation: { mutate: () => void; isPending: boolean };
  validateMutation: { mutate: () => void; isPending: boolean };
  rejectMutation: { mutate: (comment: string) => void; isPending: boolean };
  regeneratePlansMutation: { mutate: (payload: { start_date?: string }) => void; isPending: boolean };
  amortStartDate: string;
  setAmortStartDate: (date: string) => void;
  attachedDocs?: Array<{ id: string; attributes: { category: string } }>;
}

export const LoanHeader: React.FC<LoanHeaderProps> = ({
  folder,
  isSuperAdmin,
  canRecalculate,
  submitMutation,
  validateMutation,
  rejectMutation,
  regeneratePlansMutation,
  amortStartDate,
  setAmortStartDate,
  attachedDocs = []
}) => {
  const navigate = useNavigate();
  const canEdit = isSuperAdmin || !['validated', 'rejected'].includes(folder.status);
  const [rejectComment, setRejectComment] = useState('');

  const uploadedCategories = attachedDocs.map(doc => doc.attributes.category);
  
  const missingDocuments = REQUIRED_DOCUMENTS_FOR_VALIDATION.filter(
    doc => !uploadedCategories.includes(doc)
  );

  const hasAllRequiredDocs = missingDocuments.length === 0;
  const presentDocsCount = REQUIRED_DOCUMENTS_FOR_VALIDATION.length - missingDocuments.length;

  const handleReject = () => {
    if (rejectComment.trim()) {
      rejectMutation.mutate(rejectComment.trim());
      setRejectComment('');
    }
  };

  const { missingFields, missingDocs } = checkLoanCompleteness(folder, attachedDocs);
  const isComplete = missingFields.length === 0 && missingDocs.length === 0;
  const showCompletenessBadge = !['validated', 'closed', 'terminated'].includes(folder.status);

  const currentStatus = statusConfig[folder.status];

  return (
    <div className="flex flex-col gap-4 mb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {showCompletenessBadge && (
            <Badge 
              variant="outline" 
              className={`px-3 py-2 text-sm font-semibold rounded-full border-2 flex items-center gap-1.5 ${
                isComplete 
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              {isComplete ? (
                <>
                  <FileCheck className="w-3.5 h-3.5" />
                  Dossier complet
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5" />
                  Dossier incomplet
                </>
              )}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {canEdit && (
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => navigate({ to: '/gestion-dossiers/nouveau', search: { id: folder.id } })}
          className="text-muted-foreground hover:text-foreground"
        >
          <Pencil className="h-4 w-4 mr-1.5" />
          Modifier
        </Button>
      )}

      {folder.status === 'submitted' && (
        <>
          <Dialog>
            <DialogTrigger
              render={
                <Button 
                  size="sm"
                  className=" text-white font-semibold transition-all active:scale-95 gap-2"
                >
                  <CheckCircle2 className="h-4.5 w-4.5" />
                  Valider
                </Button>
              }
            />
            <DialogPopup className="sm:max-w-lg">
              <DialogHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100">
                    <FileCheck className="h-5 w-5 text-emerald-600" />
                  </div>
                  <div>
                    <DialogTitle>Valider le dossier</DialogTitle>
                    <DialogDescription className="mt-1">
                      Vérification des documents requis
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>
              
              <div className="space-y-4 px-6 py-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Documents présents</span>
                  <span className={`text-sm font-medium ${hasAllRequiredDocs ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {presentDocsCount} / {REQUIRED_DOCUMENTS_FOR_VALIDATION.length}
                  </span>
                </div>
                
                <div className="rounded-lg border divide-y">
                  {REQUIRED_DOCUMENTS_FOR_VALIDATION.map((doc) => {
                    const isPresent = uploadedCategories.includes(doc);
                    return (
                      <div 
                        key={doc} 
                        className={`flex items-center justify-between px-3 py-2.5 ${!isPresent ? 'bg-red-50/50' : ''}`}
                      >
                        <div className="flex items-center gap-2.5">
                          {isPresent ? (
                            <div className="h-5 w-5 rounded-full bg-emerald-100 flex items-center justify-center">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            </div>
                          ) : (
                            <div className="h-5 w-5 rounded-full bg-red-100 flex items-center justify-center">
                              <XCircle className="h-3 w-3 text-red-500" />
                            </div>
                          )}
                          <span className={`text-sm ${!isPresent ? 'text-red-700 font-medium' : 'text-foreground'}`}>
                            {getDocumentLabel(doc)}
                          </span>
                        </div>
                        <span className={`text-xs font-medium ${isPresent ? 'text-emerald-600' : 'text-red-500'}`}>
                          {isPresent ? 'Présent' : 'Manquant'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {!hasAllRequiredDocs && (
                  <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200">
                    <FileWarning className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-amber-800">
                        Documents manquants détectés
                      </p>
                      <p className="text-xs text-amber-700 mt-0.5">
                        {missingDocuments.length} document(s) obligatoire(s) non trouvé(s). 
                        Vous pouvez tout de même valider le dossier.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="px-6 pb-6 pt-4">
                <DialogClose render={<Button variant="outline">Annuler</Button>} />
                <DialogClose
                  render={
                    <Button 
                      className="bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => validateMutation.mutate()}
                      disabled={validateMutation.isPending}
                    >
                      {validateMutation.isPending ? 'Validation...' : 'Valider le dossier'}
                    </Button>
                  }
                />
              </DialogFooter>
            </DialogPopup>
          </Dialog>

          <Dialog>
            <DialogTrigger
              render={
                <Button 
                  variant="destructive"
                  size="sm"
                  className="font-semibold transition-all active:scale-95 gap-2"
                >
                  <XCircle className="h-4.5 w-4.5" />
                  Rejeter
                </Button>
              }
            />
            <DialogPopup className="sm:max-w-md">
              <DialogHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                    <XCircle className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <DialogTitle>Rejeter le dossier</DialogTitle>
                    <DialogDescription className="mt-1">
                      Cette action nécessite un motif de rejet
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>
              
              <div className="space-y-3 px-6 py-4">
                <div>
                  <Label className="text-sm font-medium">Motif du rejet</Label>
                  <Textarea
                    value={rejectComment}
                    onChange={(e) => setRejectComment(e.target.value)}
                    placeholder="Décrivez la raison du rejet..."
                    className="mt-2 min-h-[100px] resize-none"
                  />
                </div>
                
                <div className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-50">
                  <MessageSquare className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <p className="text-xs text-muted-foreground">
                    Le motif sera communiqué au demandeur et enregistré dans l'historique du dossier.
                  </p>
                </div>
              </div>

              <DialogFooter className="px-6 pb-6 pt-4">
                <DialogClose render={<Button variant="outline">Annuler</Button>} />
                <DialogClose
                  render={
                    <Button 
                      variant="destructive"
                      onClick={handleReject}
                      disabled={rejectMutation.isPending || !rejectComment.trim()}
                    >
                      {rejectMutation.isPending ? 'Rejet en cours...' : 'Confirmer le rejet'}
                    </Button>
                  }
                />
              </DialogFooter>
            </DialogPopup>
          </Dialog>
        </>
      )}

          {folder.status === 'creation' && (
            <Dialog>
              <DialogTrigger
                render={
                  <Button size="sm" disabled={submitMutation.isPending} className="gap-1.5">
                    <Send className="h-4 w-4" />
                    {submitMutation.isPending ? 'Envoi...' : 'Soumettre'}
                  </Button>
                }
              />
              <DialogPopup className="sm:max-w-sm">
                <DialogHeader className="pb-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                      <Send className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <DialogTitle>Soumettre le dossier</DialogTitle>
                      <DialogDescription className="mt-1">
                        Envoyer pour validation
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>
                
                <div className="px-6 py-4">
                  <p className="text-sm text-muted-foreground">
                    Une fois soumis, le dossier sera verrouillé et transmis pour validation. 
                    Assurez-vous que toutes les informations sont correctes.
                  </p>
                </div>

                <DialogFooter className="px-6 pb-6 pt-4">
                  <DialogClose render={<Button variant="outline">Annuler</Button>} />
                  <DialogClose
                    render={
                      <Button onClick={() => submitMutation.mutate()}>
                        <Send className="h-4 w-4 mr-1.5" />
                        Soumettre
                      </Button>
                    }
                  />
                </DialogFooter>
              </DialogPopup>
            </Dialog>
          )}

          {folder.status === 'validated' && canRecalculate && (
            <Dialog>
              <DialogTrigger
                render={
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <Calendar className="h-4 w-4" />
                    Recalculer
                  </Button>
                }
              />
              <DialogPopup className="sm:max-w-sm">
                <DialogHeader className="pb-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100">
                      <Calendar className="h-5 w-5 text-violet-600" />
                    </div>
                    <div>
                      <DialogTitle>Recalcul de l'échéancier</DialogTitle>
                      <DialogDescription className="mt-1">
                        Définir une nouvelle date de début
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>
                
                <div className="space-y-2 px-6 py-4">
                  <Label className="text-sm font-medium">Date de début</Label>
                  <Popover>
                    <PopoverTrigger 
                      render={
                        <Button 
                          variant="outline" 
                          className="w-full justify-start text-left font-normal"
                        >
                          <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                          {amortStartDate ? format(parseISO(amortStartDate), 'dd MMMM yyyy') : 'Sélectionner une date'}
                        </Button>
                      }
                    />
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarPicker
                        mode="single"
                        selected={amortStartDate ? parseISO(amortStartDate) : undefined}
                        onSelect={(date) => date && setAmortStartDate(format(date, 'yyyy-MM-dd'))}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <DialogFooter className="px-6 pb-6 pt-4">
                  <DialogClose render={<Button variant="outline">Annuler</Button>} />
                  <DialogClose
                    render={
                      <Button 
                        onClick={() => regeneratePlansMutation.mutate({ start_date: amortStartDate })} 
                        disabled={regeneratePlansMutation.isPending}
                      >
                        {regeneratePlansMutation.isPending ? 'Calcul...' : 'Recalculer'}
                      </Button>
                    }
                  />
                </DialogFooter>
              </DialogPopup>
            </Dialog>
          )}
        </div>
      </div>
    </div>
  );
};
