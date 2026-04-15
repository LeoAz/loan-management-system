import React from 'react';
import { 
  FileText, 
  Briefcase, 
  Globe, 
  Clock, 
  User, 
  Calendar, 
  Plus, 
  FileIcon, 
  Eye, 
  Trash2,
  MapPin,
  Phone
} from 'lucide-react';
import { 
  Frame, 
  FrameHeader, 
  FrameTitle, 
  FramePanel 
} from '@/components/ui/frame';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileUploadManager } from '../file-upload-manager';
import type { LoanFolder } from '../../types';
import { formatAmount, formatDateFull, getDocumentLabel } from './utils';

interface Document {
  id: string;
  attributes: {
    filename: string;
    category: string;
    download_url?: string;
  };
}

interface LoanDetailsTabProps {
  folder: LoanFolder;
  attachedDocs: Document[];
  isLoadingDocs: boolean;
  selectedFiles: File[];
  isUploading: boolean;
  handleFilesChange: (files: File[]) => void;
  setIsUploadModalOpen: (open: boolean) => void;
  setPreviewDoc: (doc: Document | null) => void;
  setDocToDelete: (doc: { id: string; filename: string } | null) => void;
  generatedDocs: Document[];
  isLoadingGenerated: boolean;
}

const InfoField: React.FC<{ label: string; value?: string | null; icon?: React.ReactNode }> = ({ 
  label, 
  value, 
  icon 
}) => (
  <div className="space-y-1.5">
    <span className="text-sm font-medium text-muted-foreground">{label}</span>
    <div className="flex items-center gap-2">
      {icon}
      <span className="text-base font-medium">{value || '—'}</span>
    </div>
  </div>
);

export const LoanDetailsTab: React.FC<LoanDetailsTabProps> = ({
  folder,
  attachedDocs,
  isLoadingDocs,
  selectedFiles,
  isUploading,
  handleFilesChange,
  setIsUploadModalOpen,
  setPreviewDoc,
  setDocToDelete,
  generatedDocs,
  isLoadingGenerated
}) => {
  const canUpload = folder.status === 'creation' || folder.status === 'submitted';
  const canDelete = folder.status === 'creation' || folder.status === 'submitted';
  const formattedAmount = formatAmount(folder.amount_requested) + ' ' + (folder.country?.currency || 'XOF');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Frame>
            <FrameHeader>
              <FrameTitle className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-muted-foreground" />
                Détails de la demande
              </FrameTitle>
            </FrameHeader>
            <FramePanel>
              <div className="grid grid-cols-2 gap-6">
                <InfoField label="Type de prêt" value={folder.loan_type?.name} />
                <InfoField 
                  label="Montant sollicité" 
                  value={formattedAmount} 
                />
                <InfoField 
                  label="Pays" 
                  value={`${folder.country?.name} (${folder.country?.code})`}
                  icon={<Globe className="h-3.5 w-3.5 text-muted-foreground" />}
                />
                <InfoField 
                  label="Durée" 
                  value={`${folder.applied_duration_months || folder.loan_type?.duration_months} mois`}
                  icon={<Clock className="h-3.5 w-3.5 text-muted-foreground" />}
                />
              </div>
            </FramePanel>
          </Frame>

          <Frame>
            <FrameHeader>
              <FrameTitle className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                Emprunteur & Garant
              </FrameTitle>
            </FrameHeader>
            <FramePanel>
              <div className="space-y-6">
                <div>
                  <Badge variant="neutral" size="sm" className="mb-4">Emprunteur</Badge>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <InfoField 
                      label="Nom complet" 
                      value={`${folder.applicant?.first_name} ${folder.applicant?.last_name}`} 
                    />
                    <InfoField label="Email" value={folder.applicant?.email} />
                    <InfoField 
                      label="Téléphone" 
                      value={folder.applicant?.phone}
                      icon={<Phone className="h-3.5 w-3.5 text-muted-foreground" />}
                    />
                    <InfoField label="Compte Amplitude" value={folder.applicant?.amplitude_account_number} />
                    <InfoField 
                      label="Date de naissance" 
                      value={formatDateFull(folder.applicant?.birth_date)}
                      icon={<Calendar className="h-3.5 w-3.5 text-muted-foreground" />}
                    />
                    <InfoField label="Profession" value={folder.applicant?.profession} />
                    <div className="col-span-2">
                      <InfoField 
                        label="Adresse" 
                        value={[folder.applicant?.address, folder.applicant?.city].filter(Boolean).join(', ')}
                        icon={<MapPin className="h-3.5 w-3.5 text-muted-foreground" />}
                      />
                    </div>
                    <InfoField 
                      label="Pièce d'identité" 
                      value={folder.applicant?.id_number ? `${folder.applicant?.id_type} - ${folder.applicant?.id_number}` : null} 
                    />
                  </div>
                </div>

                {folder.guarantor && (
                  <>
                    <Separator />
                    <div>
                      <Badge variant="neutral" size="sm" className="mb-4">Garant</Badge>
                      <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                        <InfoField 
                          label="Nom complet" 
                          value={`${folder.guarantor.first_name} ${folder.guarantor.last_name}`} 
                        />
                        <InfoField label="Email" value={folder.guarantor.email} />
                        <InfoField 
                          label="Téléphone" 
                          value={folder.guarantor.phone}
                          icon={<Phone className="h-3.5 w-3.5 text-muted-foreground" />}
                        />
                        <InfoField 
                          label="Date de naissance" 
                          value={formatDateFull(folder.guarantor.birth_date)}
                          icon={<Calendar className="h-3.5 w-3.5 text-muted-foreground" />}
                        />
                        <InfoField label="Profession" value={folder.guarantor.profession} />
                        <div className="col-span-2">
                          <InfoField 
                            label="Adresse" 
                            value={[folder.guarantor.address, folder.guarantor.city].filter(Boolean).join(', ')}
                            icon={<MapPin className="h-3.5 w-3.5 text-muted-foreground" />}
                          />
                        </div>
                        <InfoField 
                          label="Pièce d'identité" 
                          value={folder.guarantor.id_number ? `${folder.guarantor.id_type} - ${folder.guarantor.id_number}` : null} 
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </FramePanel>
          </Frame>
        </div>

        <div className="space-y-6">
          <Frame>
            <FrameHeader>
              <FrameTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                Documents joints
                <Badge variant="neutral" size="sm">{attachedDocs.length}</Badge>
              </FrameTitle>
            </FrameHeader>
            <FramePanel>
              {canUpload && (
                <div className="mb-4 pb-4 border-b space-y-3">
                  <FileUploadManager onChange={handleFilesChange} value={selectedFiles} />
                  <div className="flex justify-end">
                    <Button 
                      size="xs" 
                      onClick={() => setIsUploadModalOpen(true)}
                      disabled={isUploading || selectedFiles.length === 0}
                    >
                      {isUploading ? (
                        <Clock className="h-3 w-3 animate-spin" />
                      ) : (
                        <>
                          <Plus className="h-3 w-3" />
                          Ajouter
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
              
              {isLoadingDocs ? (
                <div className="space-y-2">
                  {[1, 2].map(i => <div key={i} className="h-9 bg-muted animate-pulse rounded" />)}
                </div>
              ) : attachedDocs.length > 0 ? (
                <div className="space-y-1">
                  {attachedDocs.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50 transition-colors group">
                      <a 
                        href={doc.attributes.download_url} 
                        download={doc.attributes.filename}
                        className="flex items-center gap-2 min-w-0 flex-1 hover:text-primary transition-colors cursor-pointer"
                        title="Télécharger"
                      >
                        <FileIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium truncate">{doc.attributes.filename}</span>
                          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
                            {getDocumentLabel(doc.attributes.category)}
                          </span>
                        </div>
                      </a>
                      <div className="flex items-center gap-0.5">
                         <Button 
                           variant="ghost" 
                           size="icon-xs"
                           title="Aperçu"
                           onClick={() => setPreviewDoc({
                             id: doc.id,
                             filename: doc.attributes.filename,
                             download_url: doc.attributes.download_url,
                             category: doc.attributes.category
                           })}
                         >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        {canDelete && (
                          <Button 
                            variant="ghost" 
                            size="icon-xs"
                            title="Supprimer"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => setDocToDelete({ id: doc.id, filename: doc.attributes.filename })}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-center text-muted-foreground py-4">Aucun document</p>
              )}
            </FramePanel>
          </Frame>

          <Frame>
            <FrameHeader>
              <FrameTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                Générés
                <Badge variant="neutral" size="sm">{generatedDocs.length}</Badge>
              </FrameTitle>
            </FrameHeader>
            <FramePanel>
              {isLoadingGenerated ? (
                <div className="space-y-2">
                  {[1, 2].map(i => <div key={i} className="h-9 bg-muted animate-pulse rounded" />)}
                </div>
              ) : generatedDocs.length > 0 ? (
                <div className="space-y-1">
                  {generatedDocs.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50 transition-colors group">
                      <a 
                        href={doc.attributes.download_url} 
                        download={doc.attributes.filename}
                        className="flex items-center gap-2 min-w-0 flex-1 hover:text-primary transition-colors cursor-pointer"
                        title="Télécharger"
                      >
                        <FileIcon className="h-4 w-4 text-emerald-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm truncate">{doc.attributes.filename}</p>
                          <p className="text-xs text-muted-foreground capitalize">
                            {doc.attributes.category.replace(/_/g, ' ').toLowerCase()}
                          </p>
                        </div>
                      </a>
                      <div className="flex items-center gap-0.5">
                         <Button 
                           variant="ghost" 
                           size="icon-xs"
                           title="Aperçu"
                           onClick={() => setPreviewDoc({
                             id: doc.id,
                             filename: doc.attributes.filename,
                             download_url: doc.attributes.download_url,
                             category: doc.attributes.category
                           })}
                         >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-center text-muted-foreground py-4">Aucun document généré</p>
              )}
            </FramePanel>
          </Frame>
        </div>
      </div>
    </div>
  );
};
