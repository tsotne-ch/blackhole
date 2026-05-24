"use client";

import { useCallback, useEffect, useState } from "react";

export type IntegrityViolationType =
  | "tab_switch"
  | "window_blur"
  | "copy"
  | "cut"
  | "paste"
  | "context_menu"
  | "print"
  | "devtools_shortcut";

export interface IntegrityViolation {
  type: IntegrityViolationType;
  at: number;
}

const BLOCKED_KEYS = new Set([
  "c",
  "x",
  "v",
  "a",
  "p",
  "u",
  "s",
]);

export function useInterviewIntegrity(enabled = true) {
  const [tabAway, setTabAway] = useState(false);
  const [violations, setViolations] = useState<IntegrityViolation[]>([]);

  const record = useCallback((type: IntegrityViolationType) => {
    setViolations((prev) => [...prev, { type, at: Date.now() }]);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const onVisibility = () => {
      const hidden = document.hidden;
      setTabAway(hidden);
      if (hidden) record("tab_switch");
    };

    const onBlur = () => {
      if (document.hidden) return;
      setTabAway(true);
      record("window_blur");
    };

    const onFocus = () => {
      if (!document.hidden) setTabAway(false);
    };

    const onPageHide = () => {
      setTabAway(true);
      record("tab_switch");
    };

    const onCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      record("copy");
    };

    const onCut = (e: ClipboardEvent) => {
      e.preventDefault();
      record("cut");
    };

    const onPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      record("paste");
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      record("context_menu");
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const meta = e.metaKey || e.ctrlKey;

      if (meta && BLOCKED_KEYS.has(key)) {
        e.preventDefault();
        if (key === "p") record("print");
        else if (key === "c") record("copy");
        else if (key === "x") record("cut");
        else if (key === "v") record("paste");
        return;
      }

      if (
        e.key === "F12" ||
        (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(key)) ||
        (meta && e.altKey && key === "i")
      ) {
        e.preventDefault();
        record("devtools_shortcut");
      }
    };

    const onBeforePrint = () => {
      record("print");
    };

    const onDragStart = (e: DragEvent) => {
      e.preventDefault();
    };

    const onSelectStart = (e: Event) => {
      e.preventDefault();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCut);
    document.addEventListener("paste", onPaste);
    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("beforeprint", onBeforePrint);
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("selectstart", onSelectStart);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("beforeprint", onBeforePrint);
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("selectstart", onSelectStart);
    };
  }, [enabled, record]);

  const violationCount = violations.length;
  const tabSwitchCount = violations.filter(
    (v) => v.type === "tab_switch" || v.type === "window_blur",
  ).length;

  return {
    tabAway,
    violations,
    violationCount,
    tabSwitchCount,
    record,
  };
}
