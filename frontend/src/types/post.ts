export interface Author {
  id: number;
  username: string;
  nickname: string;
  avatar_url: string;
  level?: number;
  xp?: number;
}

export interface Post {
  id: number;
  content: string;
  sentiment: string;
  view_count: number;
  status: string;
  created_at: string;
  likeCount?: number;
  commentCount?: number;
  repostCount?: number;
  isLiked?: boolean;
  isReposted?: boolean;
  original_post_id?: number;
  original_post?: Post;
  hashtags?: string[];
  author: Author;
}
