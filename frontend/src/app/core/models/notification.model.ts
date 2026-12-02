/** Named AppNotification because Notification is already a browser type. */
export interface AppNotification {
  id: number;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}