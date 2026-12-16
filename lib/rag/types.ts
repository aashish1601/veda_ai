export type TextbookMetadata = {
  id: string;
  title: string;
  subject: string;
  classLevel: string;
  fileName: string;
  pageCount: number;
  chunkCount: number;
  createdAt: string;
};

export type ExtractedPage = {
  page: number;
  text: string;
};

export type RetrievedPassage = {
  bookId: string;
  bookTitle: string;
  subject: string;
  classLevel: string;
  page: number;
  content: string;
  score: number;
};

export type TextbookCitation = {
  bookId: string;
  bookTitle: string;
  page: number;
  excerpt: string;
};

export type PageTextLine = {
  id: string;
  page: number;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
};
