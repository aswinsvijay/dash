import { useEffect, useMemo, useState } from "react";
import { Button, tokens } from "@fluentui/react-components";
import {
  ChevronLeft20Regular,
  ChevronRight20Regular,
} from "@fluentui/react-icons";

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function CalendarView() {
  const [now, setNow] = useState(() => new Date());
  const [viewMonth, setViewMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedKey, setSelectedKey] = useState(() => toDateKey(new Date()));

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const calendarCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(new Date(year, month, day));
    }
    return cells;
  }, [viewMonth]);

  const todayKey = toDateKey(now);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Month Grid */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 14,
        }}
      >
        <span style={{ fontSize: 16, fontWeight: 600 }}>
          {viewMonth.toLocaleDateString([], {
            month: "long",
            year: "numeric",
          })}
        </span>
        <div style={{ display: "flex", gap: 4 }}>
          <Button
            appearance="subtle"
            icon={<ChevronLeft20Regular />}
            onClick={() =>
              setViewMonth(
                new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1),
              )
            }
          />
          <Button
            appearance="subtle"
            icon={<ChevronRight20Regular />}
            onClick={() =>
              setViewMonth(
                new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1),
              )
            }
          />
          <Button
            appearance="secondary"
            onClick={() => {
              const today = new Date();
              setViewMonth(new Date(today.getFullYear(), today.getMonth(), 1));
              setSelectedKey(toDateKey(today));
            }}
          >
            Jump to Today
          </Button>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: 6,
          textAlign: "center",
          fontSize: 12,
          color: "var(--subtle-text)",
          marginBottom: 8,
        }}
      >
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: 6,
        }}
      >
        {calendarCells.map((date, idx) => {
          if (!date) return <div key={`empty-${idx}`} />;
          const key = toDateKey(date);
          const isToday = key === todayKey;
          const isSelected = key === selectedKey;

          return (
            <button
              key={key}
              onClick={() => setSelectedKey(key)}
              style={{
                position: "relative",
                height: 44,
                borderRadius: 6,
                border: isSelected
                  ? `1px solid ${tokens.colorPaletteBlueBackground2}`
                  : "1px solid transparent",
                background: isToday
                  ? `${tokens.colorPaletteBlueBackground2}`
                  : isSelected
                    ? "var(--nav-active-bg)"
                    : "transparent",
                color: "inherit",
                fontFamily: "inherit",
                fontWeight: isToday || isSelected ? 600 : 400,
                cursor: "pointer",
              }}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
