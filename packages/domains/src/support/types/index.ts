export type SupportMessageStatus = 'UNREAD' | 'READ' | 'REPLIED';

export interface SupportMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: SupportMessageStatus;
  reply?: string | null;
  createdAt: string;
  updatedAt: string;
}
