export interface AuthUser {
  id: number;
  username: string;
  nickname: string;
  email: string;
  avatar_url: string;
  is_email_verified: boolean;
  is_two_fa_enabled: boolean;
  provider: string;
  hasPassword: boolean;
  role: 'user' | 'admin' | 'moderator';
  created_at: string;
  bio?: string;
  country?: string;
  website_url?: string;
  birth_date?: string;
  show_birth_date?: boolean;
}

export interface UserProfile extends AuthUser {
  banner_url?: string;
  bio?: string;
  country?: string;
  website_url?: string;
  birth_date?: string;
  show_birth_date?: boolean;
  level?: number;
  xp?: number;
  is_banned?: boolean;
}

export interface UserStats {
  joined_date: string;
  total_posts: number;
  total_likes: number;
  total_friends: number;
}

export interface UserSearchType {
  id: number;
  username: string;
  nickname: string;
  avatar_url: string;
  bio?: string;
  friendship?: {
    status: 'none' | 'pending' | 'accepted' | 'declined' | 'blocked';
    isSender: boolean;
  } | null;
}


