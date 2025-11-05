
export enum ExamType {
  FAT = 'FAT',
  SEM = 'SEM',
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}
