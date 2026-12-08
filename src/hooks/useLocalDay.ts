import { useEffect, useState } from "react";

export function useLocalDay() {
  const [day, setDay] = useState(() => new Date().toDateString());

  useEffect(() => {
    let timeout: number;
    function update() {
      window.clearTimeout(timeout);
      const now = new Date();
      setDay(now.toDateString());
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timeout = window.setTimeout(update, next.getTime() - now.getTime());
    }
    update();
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return day;
}
