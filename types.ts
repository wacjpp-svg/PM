export interface CharacterStat {
  name: string;
  count: number;
}

export interface ReplacementRule {
  id: string;
  original: string;
  replacement: string;
}

export interface ProcessedResult {
  content: string;
  stats: CharacterStat[];
}

export enum FileType {
  TXT = 'text/plain',
  DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  PDF = 'application/pdf',
  UNKNOWN = ''
}

export interface UploadedFile {
  name: string;
  type: FileType;
  content: string; // Extracted text content
  rawFile: File;
}

// Global declarations for CDN libraries
declare global {
  interface Window {
    mammoth: any;
    pdfjsLib: any;
    saveAs: any;
    docx: any;
  }
}