"use client";

import { useEffect, useState } from "react";

export function useCooldown(until: number) {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setSecondsLeft(remaining);
    }, 500);
    return () => clearInterval(timer);
  }, [until]);

  return secondsLeft;
}
