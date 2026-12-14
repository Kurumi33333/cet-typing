import { useEffect, useMemo, useState, type RefObject } from "react";
import type { CetLevel } from "../course/types";
import { speakEnglish } from "../practice/speech";
import { findLexiconEntries, validateLexicon, type LexiconData } from "../vocabulary/lexicon";

export function DeskDictionary({ level, dialogRef, onLeave }: {
  level: CetLevel; dialogRef: RefObject<HTMLDialogElement | null>; onLeave: () => void;
}) {
  const [data, setData] = useState<LexiconData | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const entries = useMemo(() => data && query.trim() ? findLexiconEntries(data, query, 8) : [], [data, query]);

  useEffect(() => {
    if (!loading || data) return;
    const controller = new AbortController();
    fetch(`/lexicon/${level.toLowerCase()}.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("词库未加载");
        return response.json() as Promise<unknown>;
      })
      .then((value) => setData(validateLexicon(value, level)))
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [loading, data, level]);

  function startLookup() {
    if (data || loading) return;
    setError(false);
    setLoading(true);
  }

  return <dialog ref={dialogRef} className="desk-dictionary" aria-labelledby="desk-dict-title"
    onKeyDown={(event) => {
      // Search inputs consume their first Escape to clear the query in Chromium.
      if (event.key === "Escape" && !event.nativeEvent.isComposing) {
        event.preventDefault();
        event.stopPropagation();
        onLeave();
      }
    }}
    onCancel={(event) => { event.preventDefault(); onLeave(); }}
    onClick={(event) => { if (event.target === event.currentTarget) onLeave(); }}>
    <div className="desk-dict-body">
      <div className="desk-dict-heading">
        <div>
          <p className="desk-label">{level === "CET4" ? "四级" : "六级"}参考词库</p>
          <h2 id="desk-dict-title">查个词</h2>
        </div>
        <button type="button" className="text-button" onClick={onLeave}>返回作答 <span aria-hidden="true">×</span></button>
      </div>
      <input type="search" aria-label="搜索英文或中文释义" placeholder="输入英文或中文释义"
        value={query} onFocus={startLookup} onChange={(event) => setQuery(event.target.value)}
        autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} />
      <div className="desk-dict-results" aria-live="polite">
        {loading && <p>正在打开词库…</p>}
        {error && <p>词库暂未加载。<button type="button" className="text-button" onClick={startLookup}>重试</button></p>}
        {data && !query.trim() && <p>练习留在原处。你可以手动查词，再回来接着写。</p>}
        {data && query.trim() && !entries.length && <p>没有找到匹配词条。</p>}
        {entries.map((entry) => <article className="lexicon-result" key={entry.word}>
          <div className="lexicon-wordline"><strong>{entry.word}</strong>
            <button type="button" aria-label={`朗读 ${entry.word}`} onClick={() => speakEnglish(entry.word, "word")}>🔊</button>
          </div>
          <span>{entry.glosses.slice(0, 3).join(" / ")}</span>
        </article>)}
      </div>
    </div>
  </dialog>;
}
