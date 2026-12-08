export interface ApiErrorBody {
  error: {
    statusCode: number;
    code: string;
    message: string;
    details?: string[];
  };
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthorSummary {
  id: string;
  name: string;
}

export interface PostSummary {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  author: AuthorSummary;
  likeCount: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PostDetail extends PostSummary {
  content: string;
  likedByMe: boolean;
}

export interface CommentItem {
  id: string;
  content: string;
  author: AuthorSummary;
  createdAt: string;
}

export interface LikeState {
  liked: boolean;
  likeCount: number;
}
