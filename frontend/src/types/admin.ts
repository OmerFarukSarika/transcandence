export interface AdminStats {
  period: string;
  kpi: {
    total_users: number;
    banned_users: number;
    total_posts: number;
    total_comments: number;
    total_likes: number;
    total_friends: number;
  };
  emotional_map: Array<{ sentiment: string; count: number }>;
}

export interface UserListItem {
  id: number;
  username: string;
  nickname: string;
  email: string;
  avatar_url: string;
  role: 'user' | 'admin' | 'moderator';
  is_banned: boolean;
  created_at: string;
}

export interface Appeal {
  id: number;
  username: string;
  nickname: string;
  avatar_url: string;
  ban_appeal_text: string;
  created_at: string;
}

export interface AdminLog {
  id: number;
  admin_nickname: string;
  action: string;
  target: string;
  details: string;
  created_at: string;
}

export interface AdminContentPost {
  id: number;
  sentiment: string;
  content: string;
  created_at: string;
}

export interface AdminContentComment {
  id: number;
  post_id: number;
  content: string;
  created_at: string;
}

export interface ContentHistory {
  nickname: string;
  total_posts: number;
  total_comments: number;
  posts: AdminContentPost[];
  comments: AdminContentComment[];
}

export interface UserAnalytics {
  kpi: {
    new_posts: number;
    new_likes: number;
    new_friends: number;
  };
  charts: {
    sentiment?: Array<{ sentiment: string; count: number }>;
    content_mix?: Array<{ type: string; value: number }>;
  };
}
