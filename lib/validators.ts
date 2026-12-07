import { containsWord, findPhrase } from "./align";
import { OutputRuleError } from "./errors";
import type { RawDiscourse, RawGrammar, RawTranslation, RawVocab } from "./raw-types";
import type { DiscourseStructure, GrammarPoint, Sentence, Translation, VocabItem } from "./types";

function sentenceMap(sentences: Sentence[]) {
  return new Map(sentences.map((s) => [s.id, s]));
}

/** 참조한 문장 ID가 모두 존재하는지 */
export function validateSentenceRefs(sentences: Sentence[], ids: string[]): void {
  const map = sentenceMap(sentences);
  const missing = ids.filter((id) => !map.has(id));
  if (missing.length) throw new OutputRuleError(`존재하지 않는 문장 ID: ${missing.join(", ")}`);
}

/** 단어목록: 지문에 없는 단어는 버리고, 너무 적게 남으면 재생성 */
export function validateVocab(sentences: Sentence[], raw: RawVocab): VocabItem[] {
  validateSentenceRefs(sentences, raw.items.map((i) => i.sentenceId));
  const map = sentenceMap(sentences);
  const seen = new Set<string>();
  const kept = raw.items.filter((item) => {
    const key = item.lemma.toLowerCase();
    if (seen.has(key)) return false;
    const s = map.get(item.sentenceId)!;
    const ok = containsWord(s.text, item.word);
    if (ok) seen.add(key);
    return ok;
  });
  const dropped = raw.items.length - kept.length;
  if (kept.length < 10 || dropped > raw.items.length / 3)
    throw new OutputRuleError(
      `단어 ${dropped}개가 해당 문장에 그대로 나오지 않거나 중복입니다. word에는 지문에 나온 철자 그대로를 쓰고, sentenceId를 정확히 지정하세요.`,
    );
  const order = new Map(sentences.map((s, i) => [s.id, i]));
  return kept.sort((a, b) => order.get(a.sentenceId)! - order.get(b.sentenceId)!);
}

/** 해석: 모든 문장에 정확히 하나씩 */
export function validateTranslation(sentences: Sentence[], raw: RawTranslation): Translation[] {
  validateSentenceRefs(sentences, raw.items.map((i) => i.sentenceId));
  const byId = new Map(raw.items.map((i) => [i.sentenceId, i]));
  const missing = sentences.filter((s) => !byId.has(s.id)).map((s) => s.id);
  if (missing.length) throw new OutputRuleError(`해석이 빠진 문장: ${missing.join(", ")}`);
  return sentences.map((s) => byId.get(s.id)!);
}

/** 문법·구문: phrase 가 문장 안에 있어야 하고 오프셋은 코드가 계산 */
export function validateGrammar(sentences: Sentence[], raw: RawGrammar): GrammarPoint[] {
  validateSentenceRefs(sentences, raw.items.map((i) => i.sentenceId));
  const map = sentenceMap(sentences);
  const bad: string[] = [];
  const points: GrammarPoint[] = [];
  for (const item of raw.items) {
    const span = findPhrase(map.get(item.sentenceId)!.text, item.phrase);
    if (!span) {
      bad.push(`"${item.phrase}" (${item.sentenceId})`);
      continue;
    }
    points.push({ ...item, start: span.start, end: span.end });
  }
  if (bad.length > 1 || points.length < 3)
    throw new OutputRuleError(`다음 구간이 해당 문장에 그대로 없습니다: ${bad.join(", ")}. phrase는 원문을 한 글자도 바꾸지 말고 복사하세요.`);
  return points;
}

/**
 * 글의 구조분석 검증
 * - parts 는 s1 부터 마지막 문장까지 빈틈·겹침 없이 차례로 이어져야 한다 (어긋나면 재생성)
 * - 신호어·바꿔 말한 표현은 지문에 실제로 있어야 한다 (없는 것은 조용히 뺀다)
 */
export function validateDiscourse(sentences: Sentence[], raw: RawDiscourse): DiscourseStructure {
  const index = new Map(sentences.map((s, i) => [s.id, i]));
  const idx = (id: string) => {
    const i = index.get(id);
    if (i === undefined) throw new OutputRuleError(`존재하지 않는 문장 ID: ${id}`);
    return i;
  };

  let expected = 0;
  for (const part of raw.parts) {
    const from = idx(part.fromId);
    const to = idx(part.toId);
    if (from !== expected)
      throw new OutputRuleError(
        `parts 가 문장을 빠짐없이 이어서 나누지 않았습니다. "${part.label}" 은(는) ${sentences[expected]?.id ?? "끝"} 에서 시작해야 합니다 (현재 ${part.fromId}).`,
      );
    if (to < from) throw new OutputRuleError(`"${part.label}" 의 toId(${part.toId}) 가 fromId(${part.fromId}) 보다 앞입니다.`);
    expected = to + 1;
  }
  if (expected !== sentences.length)
    throw new OutputRuleError(`parts 의 마지막 부분은 마지막 문장 ${sentences.at(-1)?.id} 에서 끝나야 합니다.`);

  const topicSentenceIds = raw.topicSentenceIds.filter((id) => index.has(id));

  const signals = raw.signals.flatMap((sig) => {
    const i = index.get(sig.sentenceId);
    if (i === undefined) return [];
    const span = findPhrase(sentences[i].text, sig.phrase);
    return span ? [{ ...sig, start: span.start, end: span.end }] : [];
  });

  const passage = sentences.map((s) => s.text).join(" ");
  const keywords = raw.keywords.map((k) => ({
    keyword: k.keyword,
    meaningKo: k.meaningKo,
    variants: k.variants.filter((v) => v.trim() && findPhrase(passage, v) !== null),
  }));

  return { ...raw, topicSentenceIds, signals, keywords };
}
