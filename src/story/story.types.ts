export type Highlight = {
  id: string;
  title: string;
  coverUrl: string | null;
};

export type GetHighlightsOptions = {
  limit?: number;
};
