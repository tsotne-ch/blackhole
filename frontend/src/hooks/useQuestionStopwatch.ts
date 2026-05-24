"use client";

import { useEffect, useRef, useState } from "react";

export function useQuestionStopwatch(questionId: string | null, running: boolean) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!questionId) {
      setElapsedSeconds(0);
      startedAtRef.current = null;
      return;
    }

    startedAtRef.current = Date.now();
    setElapsedSeconds(0);

    const tick = setInterval(() => {
      if (startedAtRef.current) {
        setElapsedSeconds(
          Math.floor((Date.now() - startedAtRef.current) / 1000),
        );
      }
    }, 250);

    return () => clearInterval(tick);
  }, [questionId]);

  useEffect(() => {
    if (!running && startedAtRef.current) {
      setElapsedSeconds(
        Math.floor((Date.now() - startedAtRef.current) / 1000),
      );
    }
  }, [running]);

  const getElapsed = () => {
    if (!startedAtRef.current) return elapsedSeconds;
    return Math.floor((Date.now() - startedAtRef.current) / 1000);
  };

  return { elapsedSeconds, getElapsed };
}
