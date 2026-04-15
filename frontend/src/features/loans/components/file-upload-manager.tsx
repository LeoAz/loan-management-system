"use client";

import * as React from "react";
import {
  AlertCircleIcon,
  DownloadIcon,
  FileArchiveIcon,
  FileIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  HeadphonesIcon,
  ImageIcon,
  Trash2Icon,
  UploadCloudIcon,
  VideoIcon,
} from "lucide-react";

import {
  formatBytes,
  useFileUpload,
} from "@/hooks/use-file-upload";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface FileUploadManagerProps {
  maxFiles?: number;
  maxSize?: number;
  onChange?: (files: File[]) => void;
  value?: File[];
  initialFiles?: unknown[]; // For existing files if needed
}

const getFileIcon = (file: { file: File | { type: string; name: string } }) => {
  const fileType = file.file instanceof File ? file.file.type : file.file.type;
  const fileName = file.file instanceof File ? file.file.name : file.file.name;

  if (
    fileType.includes("pdf") ||
    fileName.endsWith(".pdf") ||
    fileType.includes("word") ||
    fileName.endsWith(".doc") ||
    fileName.endsWith(".docx")
  ) {
    return <FileTextIcon className="size-4 opacity-60" />;
  }
  if (
    fileType.includes("zip") ||
    fileType.includes("archive") ||
    fileName.endsWith(".zip") ||
    fileName.endsWith(".rar")
  ) {
    return <FileArchiveIcon className="size-4 opacity-60" />;
  }
  if (
    fileType.includes("excel") ||
    fileName.endsWith(".xls") ||
    fileName.endsWith(".xlsx")
  ) {
    return <FileSpreadsheetIcon className="size-4 opacity-60" />;
  }
  if (fileType.includes("video/")) {
    return <VideoIcon className="size-4 opacity-60" />;
  }
  if (fileType.includes("audio/")) {
    return <HeadphonesIcon className="size-4 opacity-60" />;
  }
  if (fileType.startsWith("image/")) {
    return <ImageIcon className="size-4 opacity-60" />;
  }
  return <FileIcon className="size-4 opacity-60" />;
};

export function FileUploadManager({
  maxFiles = 10,
  maxSize = 10 * 1024 * 1024,
  onChange,
  value,
}: FileUploadManagerProps) {
  const [
    { files, errors },
    {
      openFileDialog,
      removeFile,
      clearFiles,
      getInputProps,
    },
  ] = useFileUpload({
    maxFiles,
    maxSize,
    multiple: maxFiles > 1,
  });

  // Synchronize internal state when controlled value becomes empty (e.g. after successful upload)
  const prevValueLength = React.useRef(value?.length || 0);
  React.useEffect(() => {
    if (value && value.length === 0 && prevValueLength.current > 0 && files.length > 0) {
      clearFiles();
    }
    prevValueLength.current = value?.length || 0;
  }, [value, files.length, clearFiles]);

  // Synchronize parent state when internal files change
  React.useEffect(() => {
    if (onChange) {
      const actualFiles = files
        .map((f) => f.file)
        .filter((f): f is File => f instanceof File);
      
      // Only call onChange if the files have actually changed to avoid infinite loops
      // and ensure the form is marked as dirty correctly
      if (JSON.stringify(actualFiles.map(f => f.name + f.size)) !== JSON.stringify((value || []).map(f => f.name + f.size))) {
        onChange(actualFiles);
      }
    }
  }, [files, onChange, value]);

  const hasFiles = files.length > 0;

  return (
    <div className="flex flex-col gap-2">
      {/* Table with files and controls */}
      <div className="flex items-center justify-between gap-2 mt-1 flex-wrap">
        <h3 className="font-medium text-xs text-muted-foreground">Fichiers à uploader ({files.length})</h3>
        <div className="flex gap-1.5">
          <Button onClick={openFileDialog} size="xs" variant="secondary" className="h-7">
            <UploadCloudIcon
              aria-hidden="true"
              className="-ms-0.5 size-3 opacity-60 mr-1"
            />
            Ajouter des fichiers
          </Button>
          {hasFiles && (
            <Button onClick={clearFiles} size="xs" variant="ghost" className="h-7 text-destructive hover:text-destructive">
              <Trash2Icon
                aria-hidden="true"
                className="-ms-0.5 size-3 opacity-60 mr-1"
              />
              Tout supprimer
            </Button>
          )}
        </div>
      </div>

      <input
        {...getInputProps()}
        aria-label="Upload files"
        className="sr-only"
      />

      {hasFiles ? (
        <div className="overflow-hidden rounded-md border bg-background">
          <Table>
            <TableHeader className="text-xs">
              <TableRow className="bg-muted/50">
                <TableHead className="h-9 py-2">Nom</TableHead>
                <TableHead className="h-9 py-2">Type</TableHead>
                <TableHead className="h-9 py-2">Taille</TableHead>
                <TableHead className="h-9 w-0 py-2 text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="text-[13px]">
              {files.map((file) => (
                <TableRow key={file.id}>
                  <TableCell className="max-w-48 py-2 font-medium">
                    <span className="flex items-center gap-2">
                      <span className="shrink-0">{getFileIcon(file)}</span>{" "}
                      <span className="truncate">{file.file.name}</span>
                    </span>
                  </TableCell>
                  <TableCell className="py-2 text-muted-foreground">
                    {file.file.type.split("/")[1]?.toUpperCase() || "INCONNU"}
                  </TableCell>
                  <TableCell className="py-2 text-muted-foreground">
                    {formatBytes(file.file.size)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap py-2 text-right">
                    <Button
                      aria-label={`Visualiser ${file.file.name}`}
                      className="size-7 text-muted-foreground/80 hover:bg-transparent hover:text-foreground"
                      onClick={() => window.open(file.preview, "_blank")}
                      size="icon"
                      variant="ghost"
                    >
                      <DownloadIcon className="size-3.5" />
                    </Button>
                    <Button
                      aria-label={`Supprimer ${file.file.name}`}
                      className="size-7 text-muted-foreground/80 hover:bg-transparent hover:text-foreground"
                      onClick={() => removeFile(file.id)}
                      size="icon"
                      variant="ghost"
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-6 border rounded-lg border-dashed bg-muted/10 text-xs text-muted-foreground">
          <p>Aucun fichier sélectionné</p>
          <Button onClick={openFileDialog} size="xs" variant="ghost" className="mt-2">
            <UploadCloudIcon className="size-3 mr-1" />
            Ajouter
          </Button>
        </div>
      )}

      {errors.length > 0 && (
        <div
          className="flex items-center gap-1 text-destructive text-xs mt-1"
          role="alert"
        >
          <AlertCircleIcon className="size-3 shrink-0" />
          <span>{errors[0]}</span>
        </div>
      )}
    </div>
  );
}
