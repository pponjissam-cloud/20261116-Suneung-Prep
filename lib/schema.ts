import { z } from "zod";
import { QUESTION_TYPES } from "./types";

/** LLM 응답 스키마. 형태만 검사하고, 지문과의 일치 여부는 validators.ts / assemble.ts 가 검사한다. */

const str = z.string().trim().min(1);
const ids = z.array(z.string());

export const rawVocabSchema = z.object({
  items: z.array(
    z.object({
      word: str,
      lemma: str,
      pos: str,
      meaningKo: str,
      ipa: z.string().optional(),
      synonyms: z.array(z.string()).default([]),
      antonyms: z.array(z.string()).default([]),
      sentenceId: str,
    }),
  ),
});

export const rawTranslationSchema = z.object({
  items: z.array(z.object({ sentenceId: str, natural: str, chunked: str })),
});

export const rawGrammarSchema = z.object({
  items: z.array(
    z.object({
      title: str,
      sentenceId: str,
      phrase: str,
      explanation: str,
      example: z.object({ en: str, ko: str }),
    }),
  ),
});

export const rawDiscourseSchema = z.object({
  pattern: str,
  patternNote: str,
  topicKo: str,
  mainIdeaKo: str,
  topicSentenceIds: ids.default([]),
  parts: z.array(z.object({ label: str, fromId: str, toId: str, summary: str })).min(1),
  signals: z.array(z.object({ sentenceId: str, phrase: str, role: str, explanation: z.string().default("") })).default([]),
  keywords: z.array(z.object({ keyword: str, meaningKo: z.string().default(""), variants: z.array(z.string()).default([]) })).default([]),
  summaryEn: str,
  summaryKo: str,
});

const common = { explanation: str, evidenceSentenceIds: ids.default([]) };
const answerIndex = z.coerce.number().int();
const notes = z.array(z.string()).default([]);

export const rawChoiceSchema = z.object({ ...common, choices: z.array(str), answerIndex, choiceNotes: notes });

export const rawBlankSchema = rawChoiceSchema.extend({ sentenceId: str, phrase: str });

export const rawSummarySchema = z.object({
  ...common,
  summary: str,
  choices: z.array(z.object({ a: str, b: str })),
  answerIndex,
  choiceNotes: notes,
});

export const rawUnderlineSchema = z.object({
  ...common,
  targets: z.array(z.object({ sentenceId: str, phrase: str, shown: str })),
  choiceNotes: notes,
});

export const rawIrrelevantSchema = z.object({ ...common, insertAfterSentenceId: str, sentence: str });

export const rawOrderSchema = z.object({ ...common, part1StartId: str, part2StartId: str, part3StartId: str });

export const rawInsertionSchema = z.object({ ...common, removedSentenceId: str });

/** API 요청 본문 */
export const analyzeRequestSchema = z.object({
  passage: z.string().min(1).max(6000),
  difficulty: z.enum(["basic", "hard"]).default("basic"),
  questionType: z.enum(QUESTION_TYPES).optional(),
});
export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;
