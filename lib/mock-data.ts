export type Region = {
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type TextbookCitation = {
  bookId: string;
  bookTitle: string;
  page: number;
  excerpt: string;
};

export type Question = {
  id: string;
  number: string;
  text: string;
  score: number;
  total: number;
  status: "answered" | "unanswered";
  feedback: string;
  regions: Region[];
  citations?: TextbookCitation[];
};

export type GradeTone = "correct" | "partial" | "wrong";

export function getQuestionGradeTone(
  q: Pick<Question, "score" | "total" | "status">,
): GradeTone {
  const score = q.score ?? 0;
  const total = q.total ?? 0;
  if (q.status === "unanswered" || score <= 0) return "wrong";
  if (total > 0 && score < total) return "partial";
  return "correct";
}

export const QUESTIONS: Question[] = [
  {
    id: "q1",
    number: "1",
    text: "Explain the concept of Neural Networks.",
    score: 4,
    total: 5,
    status: "answered",
    feedback: "Good explanation, but missed mentioning backpropagation.",
    regions: [{ page: 1, x: 10, y: 15, w: 80, h: 20 }]
  },
  {
    id: "q2",
    number: "2",
    text: "What is overfitting?",
    score: 2,
    total: 2,
    status: "answered",
    feedback: "Correctly identified as memorizing training data.",
    regions: [{ page: 1, x: 10, y: 40, w: 80, h: 15 }]
  },
  {
    id: "q3",
    number: "3",
    text: "Describe the differences between supervised and unsupervised learning.",
    score: 0,
    total: 5,
    status: "unanswered",
    feedback: "No answer found.",
    regions: []
  }
];

export const UNMATCHED_REGIONS: Region[] = [
  { page: 2, x: 10, y: 10, w: 80, h: 15 }
];
