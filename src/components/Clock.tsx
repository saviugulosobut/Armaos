import { useState, useEffect } from "react";
export default function Clock({ small = false }) {
  const [now, set] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => set(new Date()), 10000);
    return () => clearInterval(id);
  }, []);
  const time = now.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return small ? (
    <time>{time}</time>
  ) : (
    <div className="clock">
      <time>{time}</time>
      <div>
        {now.toLocaleDateString("pt-BR", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
      </div>
    </div>
  );
}
