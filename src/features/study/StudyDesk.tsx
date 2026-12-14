import "./desk.css";
import { useRef, useState } from "react";
import { db } from "../../lib/storage/db";
import { PracticeScreen } from "../practice/PracticeScreen";
import { advanceRound, canRecordRound, courseSteps, localStudyDay, roundTotals, writeRound, type Draft, type StudyRound } from "./round";

export function StudyDesk({ initial, temporary = false, onBack }: { initial: StudyRound; temporary?: boolean; onBack: () => void }) {
  const [round, setRound] = useState(initial);
  const latest = useRef(round);
  const [notice, setNotice] = useState("");
  const label = round.level === "CET4" ? "四级" : "六级";
  const hasMore = round.cursor < round.entries.length;
  const completed = roundTotals(round);

  function persistDraft(index: number, draft: Draft) {
    if (latest.current.cursor !== index) return;
    latest.current = { ...latest.current, draft };
    if (!temporary) writeRound(latest.current);
  }

  function solved(index: number) {
    const prev = latest.current;
    const next = advanceRound(prev, index);
    if (prev === next) return;
    // Save immediately; rendering changes only after the existing success
    // animation. Returning to the homepage or refreshing cannot undo a pass.
    latest.current = next;
    const entry = prev.entries[index];
    const steps = courseSteps(prev.level);
    const at = steps.findIndex(({ exercise }) => exercise.id === entry.id);
    const terminal = entry.kind === "course" && at === steps.length - 1 ? entry.id : undefined;
    const status = temporary ? "unavailable" : writeRound(next, false, terminal, index);
    if (status === "stale") {
      setNotice("本轮已在别处更新或清空，这里的作答不会覆盖新进度。");
      return;
    }
    if (status === "unavailable") setNotice("浏览器未保存这轮学习记录。");
    if (entry.kind === "course" && at >= 0) {
      const position = steps[at + 1] ?? steps[at];
      // Manual course routes can advance while this round is paused.
      // Compare and write inside the same IndexedDB transaction.
      void db.transaction("rw", db.progress, async () => {
        const saved = await db.progress.get(prev.level);
        const savedAt = steps.findIndex(({ exercise }) => exercise.id === saved?.exerciseId);
        if (savedAt > at) return;
        await db.progress.put({
          level: prev.level, lessonId: position.lessonId, exerciseId: position.exercise.id, updatedAt: Date.now(),
        });
      }).catch(() => setNotice("课程进度未能写入本机。"));
    }
  }

  if (!hasMore) {
    const empty = !round.entries.length;
    return <section className="desk-receipt" aria-labelledby="desk-receipt-title">
      <p className="desk-label">{round.day === localStudyDay() ? "今日学习桌" : "学习桌"} · {label}</p>
      <h1 id="desk-receipt-title">{empty ? "这一轮没有待练内容。" : "这一轮练完了。"}</h1>
      {!empty && <dl className="desk-receipt-totals">
        <div><dt>已复习</dt><dd>{completed.reviews} <span>题</span></dd></div>
        <div><dt>已练习</dt><dd>{completed.practice} <span>题</span></dd></div>
      </dl>}
      <p>{empty ? "这个等级的课程已练完，目前也没有到期错题。" : "小结只统计这轮完成的题目。"}</p>
      {notice && <p role="alert">{notice}</p>}
      <button className="primary-button" type="button" onClick={onBack}>返回首页</button>
    </section>;
  }

  return <PracticeScreen level={round.level} onBack={onBack} desk={{
    round, onDraft: persistDraft, canRecord: (index) => temporary || canRecordRound(round.id, index), onSolved: solved, onAdvance: () => setRound(latest.current),
  }} />;
}
