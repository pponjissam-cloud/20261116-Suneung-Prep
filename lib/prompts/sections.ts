import type { Sentence } from "../types";
import { passageBlock } from "./common";

export function vocabularyPrompt(sentences: Sentence[]): string {
  return `${passageBlock(sentences)}

위 지문에서 수능 필수 수준 이상의 핵심 단어·숙어 15~30개를 고르세요.
- 너무 쉬운 기초 단어(the, people, go 등)는 제외합니다.
- word: 지문에 나온 철자 그대로 (예: 지문에 "acquired"로 나오면 "acquired")
- lemma: 원형 (예: "acquire"). 숙어는 원형 표현 (예: "account for")
- pos: 품사 약어 (n. / v. / adj. / adv. / prep. / conj. / phr.)
- meaningKo: 이 지문 문맥에서의 뜻
- ipa: 발음기호 (숙어는 생략 가능)
- synonyms, antonyms: 영어 단어 0~3개씩
- sentenceId: 그 단어가 나온 문장 ID
- 같은 lemma는 한 번만

출력 형식:
{"items":[{"word":"acquired","lemma":"acquire","pos":"v.","meaningKo":"습득하다","ipa":"/əˈkwaɪər/","synonyms":["obtain","gain"],"antonyms":["lose"],"sentenceId":"s2"}]}`;
}

export function translationPrompt(sentences: Sentence[]): string {
  return `${passageBlock(sentences)}

모든 문장(${sentences.length}개)을 빠짐없이 해석하세요.
- natural: 자연스러운 한국어 해석
- chunked: 직독직해. 영어 원문을 의미 단위로 " / " 로 끊고, 각 덩어리 뒤에 괄호로 해석을 붙입니다.
  예: "What matters most (가장 중요한 것은) / is (~이다) / how you respond (당신이 어떻게 반응하는가)"

출력 형식:
{"items":[{"sentenceId":"s1","natural":"...","chunked":"..."}]}`;
}

export function grammarPrompt(sentences: Sentence[]): string {
  return `${passageBlock(sentences)}

이 지문에서 수능 어법·구문 학습에 중요한 포인트 5~10개를 고르세요.
(예: 관계대명사 what, 분사구문, 가주어-진주어, 강조구문, 도치, 동격의 that, 수 일치, 병렬구조, to부정사의 의미상 주어 등)
- title: 문법 포인트 이름 (한국어)
- sentenceId: 해당 문장 ID
- phrase: 해당 문법이 쓰인 구간. 원문을 그대로 복사 (3~12단어 권장)
- explanation: 학생 눈높이의 설명 2~4문장. 시험에 어떻게 나오는지도 포함
- example: 같은 문법을 쓴 새 예문 {"en": 영어, "ko": 해석}

출력 형식:
{"items":[{"title":"관계대명사 what","sentenceId":"s1","phrase":"What matters most","explanation":"...","example":{"en":"What I need is time.","ko":"내가 필요한 것은 시간이다."}}]}`;
}

export function discoursePrompt(sentences: Sentence[]): string {
  const last = sentences.at(-1)?.id ?? "s1";
  return `${passageBlock(sentences)}

이 지문의 "글의 구조"를 수능 독해 수업용으로 분석하세요. 문장 하나하나의 문법 구조가 아니라, 글 전체가 어떻게 전개되는지를 봅니다.

- pattern: 전개 방식 이름 하나. 다음 중 가장 알맞은 것 (필요하면 둘을 "+"로): 통념-반박, 문제-해결, 주장-근거, 일반-구체(예시), 비교-대조, 원인-결과, 시간 순서, 질문-답변, 현상-분석, 정의-설명
- patternNote: 그렇게 본 이유 1~2문장 (어느 문장의 어떤 표현이 단서인지)
- topicKo: 소재 (한국어 명사구, 10자 안팎)
- mainIdeaKo: 요지 (필자가 말하려는 핵심, 한국어 한 문장)
- topicSentenceIds: 주제문 문장 ID (보통 1개, 많아야 2개)
- parts: 글을 2~5부분으로 나눈 흐름
  · 각 부분 = 연속된 문장 [fromId ~ toId]. 첫 부분은 s1에서 시작하고, 마지막 부분은 ${last}에서 끝나며, 빠지거나 겹치는 문장이 없어야 합니다.
  · label: 그 부분의 역할 (예: "도입(통념)", "반박·주제문", "근거 1", "예시", "결론·재진술")
  · summary: 그 부분 내용 요약 (한국어 1문장)
- signals: 글의 흐름을 알려 주는 연결어·신호어 (However, For example, Therefore, In short, Yet, This is why 등). 0~8개
  · phrase: 원문 그대로 (1~4단어), sentenceId: 그 문장
  · role: 역접 / 예시 / 결론 / 인과 / 첨가 / 대조 / 강조 / 재진술 중 하나
  · explanation: 이 신호어 앞뒤로 흐름이 어떻게 바뀌는지 한국어 1문장
- keywords: 핵심어 2~4개와, 지문 속에서 같은 뜻을 바꿔 말한 표현들 (수능 빈칸·요약 문제의 단서)
  · keyword: 영어, meaningKo: 뜻, variants: 지문에 실제로 나오는 다른 표현들 (원문 그대로, 0~4개)
- summaryEn: 글 전체 요약 영어 1문장 (20단어 안팎)
- summaryKo: summaryEn 의 한국어 번역

출력 형식:
{"pattern":"통념-반박","patternNote":"[s1]의 통념을 [s2]의 However로 뒤집고 주장을 펼침","topicKo":"창의성의 원천","mainIdeaKo":"창의성은 갑작스러운 영감이 아니라 꾸준히 쌓은 습관에서 나온다.","topicSentenceIds":["s8"],"parts":[{"label":"도입(통념)","fromId":"s1","toId":"s1","summary":"..."},{"label":"반박·근거","fromId":"s2","toId":"s7","summary":"..."},{"label":"결론·주제문","fromId":"s8","toId":"s8","summary":"..."}],"signals":[{"sentenceId":"s2","phrase":"However","role":"역접","explanation":"..."}],"keywords":[{"keyword":"creativity","meaningKo":"창의성","variants":["original work","breakthroughs"]}],"summaryEn":"...","summaryKo":"..."}`;
}
