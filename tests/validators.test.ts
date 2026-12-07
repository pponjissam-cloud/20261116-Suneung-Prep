import { describe, expect, it } from "vitest";
import { alignSequential, containsWord, findPhrase } from "../lib/align";
import { OutputRuleError } from "../lib/errors";
import { splitSentences } from "../lib/split-sentences";
import { validateDiscourse, validateGrammar, validateSentenceRefs, validateTranslation, validateVocab } from "../lib/validators";

const S = splitSentences("What matters most is how you respond. People often forget this simple rule.");

describe("align", () => {
  it("findPhrase: 따옴표·대소문자 무시", () => {
    expect(findPhrase("He said “no” loudly.", '"No"')).toEqual({ start: 8, end: 12 });
  });
  it("alignSequential: 순서대로 덮어야 한다", () => {
    expect(alignSequential(S[0].text, ["What matters most", "is", "how you respond"])).not.toBeNull();
    expect(alignSequential(S[0].text, ["What matters most", "how you respond"])).toBeNull(); // is 생략
  });
  it("containsWord: 단어 경계", () => {
    expect(containsWord("The cat sat.", "cat")).toBe(true);
    expect(containsWord("The category.", "cat")).toBe(false);
  });
});

describe("validateSentenceRefs", () => {
  it("없는 ID", () => {
    expect(() => validateSentenceRefs(S, ["s1", "s9"])).toThrow(OutputRuleError);
  });
});

describe("validateVocab", () => {
  const item = (word: string, sentenceId = "s2") => ({
    word, lemma: word, pos: "n.", meaningKo: "뜻", synonyms: [], antonyms: [], sentenceId,
  });
  it("지문에 없는 단어가 많으면 규칙 오류", () => {
    expect(() => validateVocab(S, { items: [item("rule"), item("banana"), item("kiwi")] })).toThrow(OutputRuleError);
  });
  it("통과 시 지문 순서로 정렬", () => {
    const words = ["People", "often", "forget", "this", "simple", "rule"];
    const items = [...words.map((w) => item(w)), item("What", "s1"), item("matters", "s1"), item("most", "s1"), item("respond", "s1")];
    const r = validateVocab(S, { items });
    expect(r[0].sentenceId).toBe("s1");
    expect(r).toHaveLength(10);
  });
});

describe("validateTranslation", () => {
  it("빠진 문장이 있으면 규칙 오류", () => {
    expect(() => validateTranslation(S, { items: [{ sentenceId: "s1", natural: "a", chunked: "b" }] })).toThrow(OutputRuleError);
  });
});

describe("validateGrammar", () => {
  it("오프셋을 계산한다", () => {
    const ex = { en: "x", ko: "y" };
    const r = validateGrammar(S, {
      items: [
        { title: "관계대명사 what", sentenceId: "s1", phrase: "What matters most", explanation: "", example: ex },
        { title: "의문사절", sentenceId: "s1", phrase: "how you respond", explanation: "", example: ex },
        { title: "빈도부사", sentenceId: "s2", phrase: "often forget", explanation: "", example: ex },
      ],
    });
    expect(r[1].start).toBe(S[0].text.indexOf("how"));
  });
});

describe("validateDiscourse", () => {
  const S3 = splitSentences("Many think talent matters most. However, habits matter more. For example, daily practice wins. Therefore, build habits.");
  const base = {
    pattern: "통념-반박",
    patternNote: "[s2] However",
    topicKo: "습관",
    mainIdeaKo: "습관이 재능보다 중요하다.",
    topicSentenceIds: ["s2", "s9"],
    parts: [
      { label: "통념", fromId: "s1", toId: "s1", summary: "a" },
      { label: "반박·예시", fromId: "s2", toId: "s3", summary: "b" },
      { label: "결론", fromId: "s4", toId: "s4", summary: "c" },
    ],
    signals: [
      { sentenceId: "s2", phrase: "However", role: "역접", explanation: "x" },
      { sentenceId: "s3", phrase: "For instance", role: "예시", explanation: "지문에 없음" },
    ],
    keywords: [{ keyword: "habits", meaningKo: "습관", variants: ["daily practice", "not in passage"] }],
    summaryEn: "Habits beat talent.",
    summaryKo: "습관이 재능을 이긴다.",
  };
  it("통과: 오프셋 계산, 지문에 없는 신호어·표현·문장 ID는 뺀다", () => {
    const r = validateDiscourse(S3, base);
    expect(r.signals).toHaveLength(1);
    expect(r.signals[0]).toMatchObject({ phrase: "However", start: 0, end: 7 });
    expect(r.keywords[0].variants).toEqual(["daily practice"]);
    expect(r.topicSentenceIds).toEqual(["s2"]);
  });
  it("부분 사이에 빠진 문장이 있으면 규칙 오류", () => {
    const gap = { ...base, parts: [base.parts[0], { ...base.parts[1], fromId: "s3" }, base.parts[2]] };
    expect(() => validateDiscourse(S3, gap)).toThrow(OutputRuleError);
  });
  it("마지막 문장까지 덮지 않으면 규칙 오류", () => {
    expect(() => validateDiscourse(S3, { ...base, parts: base.parts.slice(0, 2) })).toThrow(OutputRuleError);
  });
  it("겹치면 규칙 오류", () => {
    const overlap = { ...base, parts: [base.parts[0], { ...base.parts[1], fromId: "s1" }, base.parts[2]] };
    expect(() => validateDiscourse(S3, overlap)).toThrow(OutputRuleError);
  });
});
