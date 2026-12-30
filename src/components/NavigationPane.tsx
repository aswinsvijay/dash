import type { ReactNode } from "react";
import type { DashboardViewDefinition } from "../types/dashboard";

type ColoredViewDefinition = DashboardViewDefinition & {
  color?: string;
  colorIcon?: ReactNode;
};

interface NavigationPaneProps {
  views: ColoredViewDefinition[];
  activeId: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onSelect: (index: number) => void;
}

const DEFAULT_ICON_COLORS = [
  "#60cdff",
  "#a890fe",
  "#6ccb5f",
  "#f7b955",
  "#ff7eb6",
  "#4fd1c5",
];

function getViewColor(view: ColoredViewDefinition, index: number): string {
  if (view.color) return view.color;

  const key = view.id.toLowerCase();
  if (key.includes("sys") || key.includes("perf") || key.includes("cpu")) {
    return "#60cdff";
  }
  if (key.includes("gpu") || key.includes("render")) {
    return "#f7b955";
  }
  if (key.includes("net")) {
    return "#6ccb5f";
  }
  if (key.includes("mem") || key.includes("ram") || key.includes("proc")) {
    return "#a890fe";
  }
  if (key.includes("disk") || key.includes("stor")) {
    return "#4fd1c5";
  }

  return DEFAULT_ICON_COLORS[index % DEFAULT_ICON_COLORS.length];
}

export function NavigationPane({
  views,
  activeId,
  onSelect,
}: NavigationPaneProps) {
  return (
    <nav
      aria-label="Primary navigation"
      style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: 16,
        overflowX: "auto",
        flexShrink: 0,
        boxSizing: "border-box",
      }}
    >
      {views.map((view, index) => {
        const isActive = view.id === activeId;
        const iconColor = getViewColor(view, index);

        return (
          <button
            key={view.id}
            type="button"
            onClick={() => onSelect(index)}
            aria-current={isActive ? "page" : undefined}
            style={{
              position: "relative",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              height: 38,
              border: "none",
              borderRadius: 8,
              background: isActive ? "var(--nav-active-bg)" : "transparent",
              color: "inherit",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: 13.5,
              fontWeight: isActive ? 600 : 400,
              whiteSpace: "nowrap",
              flexShrink: 0,
              transition: "background 120ms ease",
            }}
          >
            {isActive && (
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: 2.5,
                  borderRadius: 999,
                  background: iconColor,
                  width: "100%",
                }}
              />
            )}

            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 24,
                height: 24,
                borderRadius: 6,
                background: `${iconColor}20`,
                color: iconColor,
                flexShrink: 0,
              }}
            >
              {view.colorIcon ?? view.activeIcon ?? view.icon}
            </span>

            <span>{view.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
