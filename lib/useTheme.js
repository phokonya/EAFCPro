"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "harare-fc:theme";

export function useTheme() {
  const [theme, setTheme] = useState("dark");

  useEffect(() => {
    // localStorage/document don't exist on the server, so the real theme can
    // only be known after hydration — this corrects the "dark" default then.
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const initial = stored === "light" || stored === "dark" ? stored : "dark";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      window.localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  return { theme, toggleTheme };
}
