import { FileText, Calendar, User, Clock, MessageCircle, Eye, Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import type { Complaint } from '../types';
import { statusLabels, statusVariants } from './complaint-utils';
import { useState } from 'react';
import { Sheet, SheetPopup, SheetHeader, SheetTitle, SheetPanel, SheetClose, SheetFooter } from '@/components/ui/sheet';

interface ComplaintDetailProps {
  complaint: Complaint;
}

const InfoRow: React.FC<{ label: string; value?: string | null; icon?: React.ReactNode }> = ({ 
  label, 
  value, 
  icon 
}) => (
  <div className="space-y-1">
    <span className="text-xs text-muted-foreground">{label}</span>
    <div className="flex items-center gap-2">
      {icon}
      <span className="text-sm font-medium">{value || '—'}</span>
    </div>
  </div>
);

export function ComplaintDetail({ complaint }: ComplaintDetailProps) {
  const [viewingDoc, setViewingDoc] = useState<{ url: string; filename: string } | null>(null);

  const formatDate = (date: string) => 
    new Date(date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-semibold">{complaint.loan_folder_number}</h3>
            <Badge variant={statusVariants[complaint.status]} size="sm">
              {statusLabels[complaint.status]}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">Demande de résiliation</p>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-2 gap-4">
        <InfoRow 
          label="Date de demande" 
          value={formatDate(complaint.complaint_date)}
          icon={<Calendar className="h-3.5 w-3.5 text-muted-foreground" />}
        />
        <InfoRow 
          label="Créé par" 
          value={complaint.created_by_name}
          icon={<User className="h-3.5 w-3.5 text-muted-foreground" />}
        />
        {complaint.processed_by_name && (
          <>
            <InfoRow 
              label="Traité par" 
              value={complaint.processed_by_name}
              icon={<User className="h-3.5 w-3.5 text-muted-foreground" />}
            />
            <InfoRow 
              label="Date de traitement" 
              value={complaint.processed_at ? formatDate(complaint.processed_at) : null}
              icon={<Clock className="h-3.5 w-3.5 text-muted-foreground" />}
            />
          </>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Motif de la résiliation</span>
        </div>
        <div className="bg-muted/30 rounded-lg p-4 border">
          <p className="text-sm whitespace-pre-wrap">{complaint.reason}</p>
        </div>
      </div>

      {complaint.admin_comment && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">Commentaire administrateur</span>
          </div>
          <div className="bg-primary/5 rounded-lg p-4 border border-primary/20">
            <p className="text-sm whitespace-pre-wrap">{complaint.admin_comment}</p>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Pièces jointes</span>
          <Badge variant="neutral" size="sm">{complaint.documents?.data?.length || 0}</Badge>
        </div>
        {complaint.documents?.data?.length ? (
          <div className="space-y-1">
            {complaint.documents.data.map((doc) => (
              <div 
                key={doc.id} 
                className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 transition-colors group"
              >
                <a 
                  href={doc.attributes.download_url} 
                  download={doc.attributes.filename}
                  className="flex items-center gap-2 min-w-0 flex-1 hover:text-primary transition-colors cursor-pointer"
                  title="Télécharger"
                >
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-sm truncate">{doc.attributes.filename}</span>
                </a>
                <div className="flex items-center gap-1">
                  {doc.attributes.download_url && (
                    <>
                      <Button 
                        variant="ghost" 
                        size="xs"
                        title="Aperçu"
                        onClick={(e) => {
                          e.stopPropagation();
                          setViewingDoc({ 
                            url: doc.attributes.download_url!, 
                            filename: doc.attributes.filename 
                          });
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground py-4 text-center border rounded-lg">
            Aucune pièce jointe
          </p>
        )}
      </div>

      {/* Sheet de visualisation du document */}
      <Sheet open={!!viewingDoc} onOpenChange={(open) => !open && setViewingDoc(null)}>
        <SheetPopup side="right" variant="sidebar" className="w-full sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Prévisualisation du document</SheetTitle>
          </SheetHeader>
          <SheetPanel className="p-0 flex flex-col h-full overflow-hidden">
            {viewingDoc && (
              <div className="flex-1 bg-muted/20 relative">
                {viewingDoc.url.toLowerCase().endsWith('.pdf') || viewingDoc.url.includes('content-type=application%2Fpdf') ? (
                  <iframe 
                    src={viewingDoc.url} 
                    className="w-full h-full border-none"
                    title="Aperçu du document"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full p-4">
                    <img 
                      src={viewingDoc.url} 
                      alt="Aperçu du document" 
                      className="max-w-full max-h-full object-contain shadow-lg rounded-md"
                    />
                  </div>
                )}
              </div>
            )}
          </SheetPanel>
          <SheetFooter className="border-t p-4 flex justify-between items-center bg-background">
            <span className="text-xs text-muted-foreground truncate max-w-[200px]">
              {viewingDoc?.filename}
            </span>
            <div className="flex gap-2">
              {viewingDoc && (
                <Button variant="outline" size="sm" asChild>
                  <a href={viewingDoc.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
                    <Download className="h-4 w-4" />
                    Ouvrir original
                  </a>
                </Button>
              )}
              <SheetClose render={<Button variant="primary" size="sm">Fermer</Button>} />
            </div>
          </SheetFooter>
        </SheetPopup>
      </Sheet>
    </div>
  );
}
