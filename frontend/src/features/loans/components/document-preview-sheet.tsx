"use client";

import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ExternalLink, FileIcon, FileText } from "lucide-react";

interface DocumentPreviewSheetProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  document: {
    id: string;
    filename: string;
    download_url?: string;
    category?: string;
  } | null;
}

export function DocumentPreviewSheet({
  isOpen,
  onOpenChange,
  document,
}: DocumentPreviewSheetProps) {
  if (!document) return null;

  const isImage = /\.(jpg|jpeg|png|webp|gif)$/i.test(document.filename) || document.download_url?.includes('content-type=image');
  const isPDF = /\.pdf$/i.test(document.filename) || document.download_url?.includes('content-type=application%2Fpdf');

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-2xl w-full flex flex-col gap-0 p-0">
        <SheetHeader className="p-6 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-lg">
                {isPDF ? (
                  <FileText className="h-5 w-5 text-primary" />
                ) : isImage ? (
                  <FileIcon className="h-5 w-5 text-primary" />
                ) : (
                  <FileIcon className="h-5 w-5 text-primary" />
                )}
              </div>
              <div className="flex flex-col">
                <SheetTitle className="text-lg truncate max-w-[300px]">
                  {document.filename}
                </SheetTitle>
                <SheetDescription className="text-xs uppercase">
                  {document.category?.replace("_", " ") || "Document"}
                </SheetDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 pr-8">
              {document.download_url && (
                <>
                  <Button
                    variant="default"
                    size="sm"
                    render={(props) => (
                      <a {...props} href={document.download_url} download={document.filename}>
                        Télécharger
                      </a>
                    )}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    render={(props) => (
                      <a {...props} href={document.download_url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  />
                </>
              )}
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-auto bg-muted/30 flex items-center justify-center p-4">
          {!document.download_url ? (
            <div className="text-center p-12 bg-background border rounded-xl shadow-sm max-w-md">
              <div className="bg-red-50 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <FileIcon className="h-8 w-8 text-red-400" />
              </div>
              <h3 className="text-lg font-medium mb-2">Lien d'aperçu indisponible</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Impossible de récupérer le lien de prévisualisation auprès du service de fichiers. 
                Cela peut arriver si le service est temporairement indisponible ou si le fichier est en cours de traitement.
              </p>
              <div className="flex flex-col gap-2">
                <Button variant="outline" onClick={() => window.location.reload()}>
                  Actualiser la page
                </Button>
                <p className="text-[10px] text-muted-foreground italic">
                  ID: {document.id}
                </p>
              </div>
            </div>
          ) : isPDF ? (
            <iframe
              src={`${document.download_url}#toolbar=0`}
              className="w-full h-full rounded-md shadow-sm border bg-white"
              title={document.filename}
            />
          ) : isImage ? (
            <img
              src={document.download_url}
              alt={document.filename}
              className="max-w-full max-h-full object-contain rounded-md shadow-sm border bg-white"
            />
          ) : (
            <div className="text-center p-12 bg-background border rounded-xl shadow-sm max-w-sm">
              <FileIcon className="h-16 w-16 mx-auto mb-4 text-primary/20" />
              <h3 className="text-lg font-medium mb-2">Aperçu non disponible</h3>
              <p className="text-sm text-muted-foreground mb-6">
                Ce type de fichier ({document.filename.split('.').pop()?.toUpperCase()}) ne peut pas être prévisualisé directement.
              </p>
              <Button
                variant="default"
                render={(props) => (
                  <a {...props} href={document.download_url} download={document.filename}>
                    Télécharger pour voir
                  </a>
                )}
              />
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
