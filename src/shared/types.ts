export type FileType = "pdf" | "docx";

export interface DocumentProcessingJobData {
  uploadedFileKey: string;
  fileType: FileType;
  documentVersionId: string;
  tenantId: string;
}

export interface ChatGenerationJobData {
  chatId: string;
  generationId: string;
  message: string;
  tenantId: string;
  userId: string;
}

export interface APIResponse<T = null> {
  success: boolean;
  message: string;
  data: T;
  warning?: string;
  error?: {
    code: string;
    details?: string;
  };
}
