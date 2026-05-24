export type InternRole =
  | "Frontend Intern"
  | "Backend Intern"
  | "Full Stack Intern"
  | "Product Design Intern"
  | "Data Analyst Intern"
  | "Marketing Intern";

export type QuestionCategory =
  | "intro"
  | "motivation"
  | "resume_project"
  | "technical"
  | "coding"
  | "behavioral"
  | "culture_fit"
  | "salary"
  | "candidate_qa"
  | "wrap_up";

export interface InterviewQuestion {
  id: string;
  text: string;
  category: QuestionCategory;
  askedAt: string;
}

export interface FactualGrade {
  isFactual: boolean;
  hasDefinitiveAnswer: boolean;
  isCorrect: boolean | null;
  expectedAnswer: string | null;
  briefFeedback: string | null;
}

export interface InterviewAnswer {
  questionId: string;
  questionText: string;
  answerText: string;
  answeredAt: string;
  answerDurationSeconds?: number;
  factualGrade?: FactualGrade;
}

export interface ResumeSummary {
  skills: string[];
  projects: string[];
  education: string[];
  yearsOfExperience: number | null;
  keywords: string[];
  likelyRoleFit: string;
  rawExcerpt: string;
}

export interface FinalEvaluation {
  scoreOutOf10: number;
  score: number;
  strengths: string[];
  weaknesses: string[];
  recommendation: string;
  salary_expectation: string | null;
  summary: string;
  recommended_next_step: string;
  tags: string[];
}

export interface TranscriptEntry {
  question: InterviewQuestion;
  answer?: InterviewAnswer;
}

export interface InterviewSession {
  sessionId: string;
  candidateName: string;
  candidateFirstName?: string;
  candidateEmail: string;
  selectedRole: InternRole;
  resumeText: string | null;
  resumeSummary: ResumeSummary | null;
  currentQuestionIndex: number;
  questions: InterviewQuestion[];
  answers: InterviewAnswer[];
  transcript: TranscriptEntry[];
  startTime: string;
  endTime: string | null;
  maxDurationSeconds: number;
  completed: boolean;
  score: number | null;
  strengths: string[] | null;
  weaknesses: string[] | null;
  recommendation: string | null;
  evaluation: FinalEvaluation | null;
}

export interface NextQuestionResponse {
  sessionId: string;
  completed: boolean;
  timeRemainingSeconds: number;
  question: InterviewQuestion | null;
  questionNumber?: number;
  totalQuestions?: number;
  message?: string;
}

export type AnswerAction = "next_question" | "respond_and_stay" | "end_interview";

export interface AnswerResponse {
  sessionId: string;
  saved: boolean;
  acknowledgement: string;
  action: AnswerAction;
  interviewerReply: string;
  factualGrade?: FactualGrade;
  questionsAsked: number;
  timeRemainingSeconds: number;
}

export interface StartInterviewResponse {
  sessionId: string;
  candidateName: string;
  candidateFirstName?: string;
  selectedRole: InternRole;
  maxDurationSeconds: number;
  startTime: string;
}

export interface FinishInterviewResponse {
  sessionId: string;
  completed: boolean;
  message: string;
  answeredCount: number;
  transcript: TranscriptEntry[];
}

export type AvatarState = "idle" | "speaking" | "thinking" | "listening";

export const INTERN_ROLES: InternRole[] = [
  "Frontend Intern",
  "Backend Intern",
  "Full Stack Intern",
  "Product Design Intern",
  "Data Analyst Intern",
  "Marketing Intern",
];
