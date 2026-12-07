/** 앱 전체에서 공유하는 도메인 타입 (순수 TS, 런타임 의존성 없음) */

export type Sentence = { id: string; text: string };

export type VocabItem = {
  word: string;
  lemma: string;
  pos: string;
  meaningKo: string;
  ipa?: string;
  synonyms: string[];
  antonyms: string[];
  sentenceId: string;
};

export type Translation = { sentenceId: string; natural: string; chunked: string };

export type GrammarPoint = {
  title: string;
  sentenceId: string;
  phrase: string;
  start: number;
  end: number;
  explanation: string;
  example: { en: string; ko: string };
};

/** 글의 구조분석: 한 부분(연속된 문장들)과 그 역할 */
export type DiscoursePart = {
  /** 역할 이름. 예: "도입(통념)", "반박·주제문", "근거 1", "예시", "결론" */
  label: string;
  fromId: string;
  toId: string;
  /** 이 부분 내용 요약 (한국어) */
  summary: string;
};

/** 연결어·신호어: 글의 흐름을 바꾸거나 이어 주는 말 */
export type DiscourseSignal = {
  sentenceId: string;
  phrase: string;
  start: number;
  end: number;
  /** 예: "역접", "예시", "결론", "인과", "첨가", "대조" */
  role: string;
  explanation: string;
};

/** 핵심어와 지문 속 바꿔 말한 표현들 */
export type KeywordChain = { keyword: string; meaningKo: string; variants: string[] };

export type DiscourseStructure = {
  /** 전개 방식. 예: "통념-반박", "문제-해결", "주장-근거", "일반-구체(예시)", "비교-대조", "원인-결과", "시간 순서" */
  pattern: string;
  patternNote: string;
  topicKo: string;
  mainIdeaKo: string;
  topicSentenceIds: string[];
  parts: DiscoursePart[];
  signals: DiscourseSignal[];
  keywords: KeywordChain[];
  summaryEn: string;
  summaryKo: string;
};

export const QUESTION_TYPES = [
  "purpose",
  "mood",
  "claim",
  "gist",
  "topic",
  "title",
  "detail",
  "grammar",
  "vocabulary",
  "blank",
  "irrelevant",
  "order",
  "insertion",
  "summary",
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export type Difficulty = "basic" | "hard";

/** 문제 지문 렌더링 단위 */
export type Segment = {
  text: string;
  style?: "underline" | "blank" | "bold";
  /** ①, ( A ) 같은 앞 표시 */
  marker?: string;
};

export type Block = {
  /** (A), (B), (C) 같은 단락 라벨 */
  label?: string;
  boxed?: boolean;
  segments: Segment[];
};

export type Question = {
  id: string;
  type: QuestionType;
  stem: string;
  /** 문제에 표시할 지문(변형 포함) */
  display: Block[];
  choices: string[];
  answerIndex: number;
  explanation: string;
  evidenceSentenceIds: string[];
  /** choices 와 같은 길이. 정답 자리는 빈 문자열 */
  choiceNotes: string[];
};

export type SectionKey = "vocabulary" | "translation" | "grammar" | "discourse";

export type AnalysisResult = {
  sentences: Sentence[];
  vocabulary?: VocabItem[];
  translations?: Translation[];
  grammar?: GrammarPoint[];
  /** 글의 구조분석 */
  discourse?: DiscourseStructure;
  questions: Question[];
};
