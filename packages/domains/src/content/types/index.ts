export interface BlogPost {
  id: string;
  slug: string;
  titleId: string;
  titleEn: string;
  contentId: string;
  contentEn: string;
  excerpt?: string | null;
  coverImage?: string | null;
  author: string;
  category: string;
  tags: string[];
  isPublished: boolean;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlogFilterParams {
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface AdminTestimonial {
  id: string;
  name: string;
  content: string;
  rating: number;
  avatar?: string | null;
  isApproved: boolean;
  createdAt: string;
}

export interface AdminFAQ {
  id: string;
  questionId: string;
  questionEn: string;
  answerId: string;
  answerEn: string;
  order: number;
  isActive: boolean;
  createdAt: string;
}

export interface AdminBlogPayload {
  titleId: string;
  titleEn?: string;
  contentId: string;
  contentEn?: string;
  excerptId?: string;
  excerptEn?: string;
  coverImage?: string;
  author: string;
  category: string;
  tags?: string[];
  isPublished?: boolean;
}
