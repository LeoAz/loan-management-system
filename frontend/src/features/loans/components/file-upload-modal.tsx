"use client";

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
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { FileIcon, Clock, Trash2 } from 'lucide-react';
import { 
  DOCUMENT_CATEGORIES, 
  DOCUMENT_CATEGORY_LABELS, 
  REQUIRED_DOCUMENTS_FOR_VALIDATION 
} from './loan-details/utils';

export { DOCUMENT_CATEGORIES };

export const DOCUMENT_CATEGORIES_LIST = Object.values(DOCUMENT_CATEGORIES)
  .filter(value => (REQUIRED_DOCUMENTS_FOR_VALIDATION as readonly string[]).includes(value))
  .map(value => ({
    value,
    label: DOCUMENT_CATEGORY_LABELS[value] || value,
  }));

interface FileWithCategory {
  file: File;
  category: string;
}

interface FileUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  files: File[];
  onUpload: (filesWithCategories: FileWithCategory[]) => Promise<void>;
  isUploading: boolean;
  onRemoveFile: (index: number) => void;
}

export function FileUploadModal({ 
  isOpen, 
  onClose, 
  files, 
  onUpload, 
  isUploading,
  onRemoveFile
}: FileUploadModalProps) {
  const [filesWithCategories, setFilesWithCategories] = React.useState<FileWithCategory[]>([]);

  React.useEffect(() => {
    const defaultCategory = DOCUMENT_CATEGORIES_LIST[0]?.value || 'FINANCING_REQUEST';
    setFilesWithCategories(files.map(file => ({ file, category: defaultCategory })));
  }, [files]);

  const handleCategoryChange = (index: number, category: string) => {
    const newFiles = [...filesWithCategories];
    newFiles[index].category = category;
    setFilesWithCategories(newFiles);
  };

  const handleUpload = () => {
    onUpload(filesWithCategories);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogPopup className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Configurer les documents</DialogTitle>
          <DialogDescription>
            Veuillez spécifier la catégorie pour chaque document avant de les enregistrer.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 py-4">
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fichier</TableHead>
                  <TableHead>Catégorie</TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filesWithCategories.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2 truncate max-w-[200px]">
                        <FileIcon className="h-4 w-4 text-primary shrink-0" />
                        <span className="truncate" title={item.file.name}>{item.file.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select 
                        value={item.category} 
                        onValueChange={(value) => handleCategoryChange(index, value)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Choisir une catégorie" />
                        </SelectTrigger>
                        <SelectContent side="bottom">
                          {DOCUMENT_CATEGORIES_LIST.map((cat) => (
                            <SelectItem key={cat.value} value={cat.value}>
                              {cat.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-destructive"
                        onClick={() => onRemoveFile(index)}
                        disabled={isUploading}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={isUploading}>Annuler</Button>} />
          <Button onClick={handleUpload} disabled={isUploading || filesWithCategories.length === 0}>
            {isUploading ? (
              <>
                <Clock className="mr-2 h-4 w-4 animate-spin" />
                Upload en cours...
              </>
            ) : (
              'Enregistrer les documents'
            )}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
