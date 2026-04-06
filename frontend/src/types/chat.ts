

export interface ChatUser {
  id: number;
  username: string;
  nickname: string;
  avatar_url: string;
}

export interface Message {
  id: number;
  content: string;
  sender_id: number;
  sender: ChatUser;
  conversation_id?: number;
  conversation?: { id: number };
  is_read: boolean;
  created_at: string;
}

export interface Conversation {
  id: number;
  user_one: ChatUser;
  user_two: ChatUser;
  messages: Message[];
  updated_at: string;
}
