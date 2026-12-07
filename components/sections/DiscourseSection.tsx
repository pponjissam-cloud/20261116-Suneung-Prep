import type { DiscourseStructure, Sentence } from "@/lib/types";

/** 신호어 역할별 색 (인쇄에서도 구분되게 테두리 모양도 다르게) */
const SIGNAL_STYLE: Record<string, string> = {
  역접: "border-red-400 bg-red-50 text-red-800",
  대조: "border-red-400 bg-red-50 text-red-800",
  예시: "border-green-500 bg-green-50 text-green-800 border-dashed",
  결론: "border-blue-500 bg-blue-50 text-blue-800 border-double border-[3px]",
  재진술: "border-blue-500 bg-blue-50 text-blue-800 border-double border-[3px]",
  인과: "border-purple-400 bg-purple-50 text-purple-800 border-dotted border-2",
};
const signalStyle = (role: string) => SIGNAL_STYLE[role] ?? "border-amber-400 bg-amber-50 text-amber-800";

const num = (sentences: Sentence[], id: string) => sentences.findIndex((s) => s.id === id) + 1;

/** 문장 안의 신호어를 표시하고, 주제문이면 굵게 */
function SentenceLine({ s, n, d }: { s: Sentence; n: number; d: DiscourseStructure }) {
  const topic = d.topicSentenceIds.includes(s.id);
  const sigs = d.signals.filter((x) => x.sentenceId === s.id).sort((a, b) => a.start - b.start);
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  sigs.forEach((g, i) => {
    if (g.start < cursor) return;
    parts.push(s.text.slice(cursor, g.start));
    parts.push(
      <span key={i} className={`rounded border px-0.5 font-semibold ${signalStyle(g.role)}`}>
        {s.text.slice(g.start, g.end)}
      </span>,
    );
    cursor = g.end;
  });
  parts.push(s.text.slice(cursor));
  return (
    <p className="passage text-[0.95rem] leading-relaxed">
      <sup className="mr-1 font-sans text-[0.65rem] font-bold text-[var(--accent)]">{n}</sup>
      <span className={topic ? "font-bold underline decoration-2 underline-offset-4" : ""}>{parts}</span>
      {topic && <span className="ml-1.5 rounded bg-[var(--accent)] px-1 align-middle font-sans text-[0.65rem] font-bold text-white">주제문</span>}
    </p>
  );
}

export default function DiscourseSection({ sentences, d }: { sentences: Sentence[]; d: DiscourseStructure }) {
  return (
    <div className="space-y-6">
      {/* 한눈에 보기 */}
      <div className="avoid-break grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--line)] p-3">
          <div className="text-xs font-semibold text-[var(--muted)]">전개 방식</div>
          <div className="mt-1 text-lg font-bold text-[var(--accent)]">{d.pattern}</div>
          <p className="mt-1 text-sm leading-relaxed">{d.patternNote.replace(/\[s(\d+)\]/g, "(문장 $1)")}</p>
        </div>
        <div className="rounded-lg border border-[var(--line)] p-3">
          <div className="text-xs font-semibold text-[var(--muted)]">소재</div>
          <div className="mt-0.5 font-semibold">{d.topicKo}</div>
          <div className="mt-2 text-xs font-semibold text-[var(--muted)]">요지</div>
          <div className="mt-0.5 text-sm leading-relaxed">{d.mainIdeaKo}</div>
          {d.topicSentenceIds.length > 0 && (
            <div className="mt-2 text-xs text-[var(--muted)]">주제문: 문장 {d.topicSentenceIds.map((id) => num(sentences, id)).join(", ")}</div>
          )}
        </div>
      </div>

      {/* 글의 흐름 */}
      <div>
        <h3 className="mb-2 font-semibold">글의 흐름</h3>
        <ol className="space-y-0">
          {d.parts.map((part, i) => {
            const from = num(sentences, part.fromId);
            const to = num(sentences, part.toId);
            const lines = sentences.slice(from - 1, to);
            return (
              <li key={i} className="avoid-break">
                {i > 0 && <div className="py-1 pl-6 text-lg leading-none text-[var(--muted)]">↓</div>}
                <div className="rounded-lg border-l-4 border-[var(--accent)] bg-gray-50 p-3">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-bold">{part.label}</span>
                    <span className="text-xs text-[var(--muted)]">문장 {from === to ? from : `${from}~${to}`}</span>
                  </div>
                  <p className="mt-1 text-sm">{part.summary}</p>
                  <div className="mt-2 space-y-1 border-t border-[var(--line)] pt-2">
                    {lines.map((s, k) => (
                      <SentenceLine key={s.id} s={s} n={from + k} d={d} />
                    ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* 연결어·신호어 */}
      {d.signals.length > 0 && (
        <div className="avoid-break">
          <h3 className="mb-2 font-semibold">연결어·신호어</h3>
          <table className="w-full border-collapse text-sm">
            <tbody>
              {d.signals.map((g, i) => (
                <tr key={i} className="border-b border-[var(--line)] align-top">
                  <td className="w-32 py-1.5 pr-2">
                    <span className={`passage rounded border px-1 font-semibold ${signalStyle(g.role)}`}>{g.phrase}</span>
                  </td>
                  <td className="w-16 py-1.5 font-semibold">{g.role}</td>
                  <td className="w-14 py-1.5 text-xs text-[var(--muted)]">문장 {num(sentences, g.sentenceId)}</td>
                  <td className="py-1.5">{g.explanation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 핵심어 바꿔 말하기 */}
      {d.keywords.length > 0 && (
        <div className="avoid-break">
          <h3 className="mb-2 font-semibold">핵심어와 바꿔 말한 표현</h3>
          <ul className="space-y-1.5 text-sm">
            {d.keywords.map((k, i) => (
              <li key={i} className="flex flex-wrap items-center gap-1.5">
                <span className="passage rounded bg-[var(--accent)] px-1.5 font-semibold text-white">{k.keyword}</span>
                <span className="text-[var(--muted)]">{k.meaningKo}</span>
                {k.variants.map((v) => (
                  <span key={v} className="flex items-center gap-1.5">
                    <span className="text-[var(--muted)]">=</span>
                    <span className="passage rounded border border-[var(--line)] px-1.5">{v}</span>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 요약 */}
      <div className="avoid-break rounded-lg border-2 border-[var(--accent)] p-3">
        <div className="text-xs font-semibold text-[var(--muted)]">한 줄 요약</div>
        <p className="passage mt-1">{d.summaryEn}</p>
        <p className="mt-1 text-sm">{d.summaryKo}</p>
      </div>
    </div>
  );
}
