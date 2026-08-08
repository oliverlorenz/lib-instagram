export type ProfileMetaTags = {
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  metaDescription: string | null;
  isPrivate: boolean;
};

export type Profile = {
  username: string;
  fullName: string;
  biography: string;
  followers: number;
  followees: number;
  mediacount: number;
  isPrivate: boolean;
  profilePicUrl: string;
};

export type ProfilePostType = 'post' | 'reel';

export type ProfilePost = {
  shortcode: string;
  type: ProfilePostType;
};

export type GetPostsOptions = {
  limit?: number;
};
