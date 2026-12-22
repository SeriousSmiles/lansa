import { useState, useRef, useCallback } from "react";
import { FileText, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface CVUploadAreaProps {
  onFileUpload: (file: File) => void;
  className?: string;
  /** Hide the internal heading when the surrounding surface already titles the step */
  hideHeading?: boolean;
}

export function CVUploadArea({ onFileUpload, className }: CVUploadAreaProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const validateFile = useCallback((file: File) => {
    // Check file type - only PDF allowed
    if (file.type !== 'application/pdf') {
      toast({
        title: "Invalid file type",
        description: "Please upload a PDF file only",
        variant: "destructive",
      });
      return false;
    }

    // Check file size - max 10MB
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload a PDF smaller than 10MB",
        variant: "destructive",
      });
      return false;
    }

    return true;
  }, [toast]);

  const handleFileSelect = useCallback((file: File) => {
    if (!validateFile(file)) return;

    setSelectedFile(file);
    toast({
      title: "File ready to upload",
      description: `${file.name} is ready for analysis`,
    });
  }, [validateFile, toast]);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const handleRemoveFile = useCallback(() => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const handleUpload = () => {
    if (selectedFile) {
      onFileUpload(selectedFile);
    }
  };

  return (
    <div className={cn("w-full", className)}>
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        onChange={handleFileInputChange}
        className="hidden"
        aria-label="Choose CV PDF"
      />
      
      {selectedFile ? (
        <div className="space-y-4">
          <div className="cv-import-selected">
            <FileText className="h-8 w-8 text-primary" />
            <div className="flex-1 min-w-0">
              <p className="cv-import-filename">{selectedFile.name}</p>
              <p className="text-sm text-muted-foreground">
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRemoveFile}
              aria-label="Remove selected file"
              className="text-muted-foreground"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex gap-3">
            <Button onClick={handleUpload} className="flex-1 min-w-0">
              Analyze my CV
            </Button>
            <Button variant="outline" onClick={handleRemoveFile}>
              Change File
            </Button>
          </div>
        </div>
      ) : (
        <div
          className={cn(
            "cv-import-dropzone",
            isDragging && "is-dragging"
          )}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <div className="cv-import-drop-inner">
            <span className="cv-import-document" aria-hidden="true"><FileText className="h-7 w-7" /></span>
            <div className="space-y-2">
              <p className="text-lg font-medium text-foreground">
                  {isDragging ? "Drop your CV here" : "Your next chapter starts here"}
              </p>
              <p className="text-sm text-muted-foreground">
                Choose your CV, or drop it here
              </p>
              <p className="text-xs text-muted-foreground">
                PDF · Up to 10 MB
              </p>
            </div>
            <Button className="cv-import-choose" onClick={() => fileInputRef.current?.click()}>
              Choose my CV
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}