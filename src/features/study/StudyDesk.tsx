import "./desk.css";
import { useEffect, useRef, useState } from "react";
import { recordCoursePasses } from "../../lib/storage/db";
import { PracticeScreen } from "../practice/PracticeScreen";
import { advanceRound, canRecordRound, localStudyDay, readDesk, roundTotals, writeRound, type Draft, type StudyRound } from "./round";

export function StudyDesk({ initial, temporary = false, onBack }: { initial: StudyRound; temporary?: boolean; onBack: () => void }) {
  const [round, setRound] = useState(initial);
  const latest = useRef(round);
  const [notice, setNotice] = useState("");
  const [externalRevision, bumpExternalRevision] = useState(0);
  const label = round.level === "CET4" ? "四级" : "六级";
  const hasMore = round.cursor < round.entries.length;
  const completed = roundTotals(round);

  useEffect(() => {
    if (temporary) return;
    function syncProgress(event: StorageEvent) {
      if (event.key !== "cet-typing:study-desk" && event.key !== null) return;
      const actual = readDesk().round;
      if (actual?.id !== initial.id) {
        onBack();
      } else if (actual.cursor > latest.current.cursor) {
        latest.current = actual;
        setRound(actual);
        bumpExternalRevision((revision) => revision + 1);
      }
    }
    window.addEventListener("storage", syncProgress);
    return () => window.removeEventListener("storage", syncProgress);
  }, [initial.id, temporary, onBack]);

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
    const status = temporary ? "unavailable" : writeRound(next, false, undefined, index);
    if (status === "stale") {
      const actual = readDesk().round;
      // Reload the authoritative copy (including any newer draft), or go home
      // after a different tab reset/replaced this round.
      if (actual?.id === prev.id) {
        latest.current = actual;
        setRound(actual);
        bumpExternalRevision((revision) => revision + 1);
      } else onBack();
      return;
    }
    if (status === "unavailable") setNotice("浏览器未保存这轮学习记录。");
    const passed = next.entries.slice(0, next.cursor).filter(({ kind }) => kind === "course").map(({ id }) => id);
    void recordCoursePasses(prev.level, passed, readDesk().finishedCourses[prev.level],
      () => status !== "saved" || canRecordRound(next.id, next.cursor))
      .catch(() => setNotice("课程进度未能写入本机。"));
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

  return <PracticeScreen key={externalRevision} level={round.level} onBack={onBack} desk={{
    round, onDraft: persistDraft, canRecord: (index) => temporary || canRecordRound(round.id, index), onSolved: solved, onAdvance: () => setRound(latest.current),
  }} />;
}
