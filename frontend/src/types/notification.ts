export type NotificationCategory = 'LIKE' | 'FOLLOW' | 'COMMENT' | 'REPOST' | 'FRIEND_REQUEST' | 'FRIEND_ACCEPT' | 'SYSTEM';

export interface Notification {
  id: number;
  type: NotificationCategory;
  is_read: boolean;
  message?: string;
  created_at: string;
  sender_id: number;
  post_id?: number;
  friend_request_id?: number;
  sender: {
    username: string;
    nickname: string;
    avatar_url: string;
  };
}
