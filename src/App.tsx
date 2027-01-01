import { useEffect, useState } from "react";
import {
  FluentProvider,
  webDarkTheme,
  webLightTheme,
} from "@fluentui/react-components";
import { NavigationPane } from "./components/NavigationPane";
import { TitleBar } from "./components/TitleBar";
import { DASHBOARD_VIEWS } from "./views/registry";
import { Effect, getCurrentWindow } from "@tauri-apps/api/window";

import "./index.css";

export default function App() {
  const [activeViewIndex, setActiveViewIndex] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [now, setNow] = useState(() => new Date());

  const activeView = DASHBOARD_VIEWS[activeViewIndex];

  const nextView = () => {
    setActiveViewIndex((current) => (current + 1) % DASHBOARD_VIEWS.length);
  };

  const previousView = () => {
    setActiveViewIndex(
      (current) =>
        (current + DASHBOARD_VIEWS.length - 1) % DASHBOARD_VIEWS.length,
    );
  };

  useEffect(() => {
    const onKeyDown = async (e: KeyboardEvent) => {
      if (e.key >= "1" && e.key <= "9") {
        const idx = Number(e.key) - 1;
        if (DASHBOARD_VIEWS[idx]) {
          e.preventDefault();
          setActiveViewIndex(idx);
        }
      } else if (e.key === "ArrowRight") {
        nextView();
      } else if (e.key === "ArrowLeft") {
        previousView();
      } else if (e.ctrlKey && e.key === "Tab") {
        e.shiftKey ? previousView() : nextView();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const appWindow = getCurrentWindow();

    appWindow.setTheme(isDark ? "dark" : "light");
    appWindow.setEffects({
      effects: [Effect.Tabbed],
    });
  }, [isDark]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <FluentProvider
      theme={isDark ? webDarkTheme : webLightTheme}
      style={{
        background: "transparent",
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          height: "100%",
        }}
      >
        <TitleBar
          title={activeView.label}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
        />
        <div
          style={{
            display: "flex",
            flex: 1,
            minHeight: 0,
            flexDirection: "column",
            padding: 20,
            gap: 24,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              width: "100%",
              justifyContent: "space-between",
            }}
          >
            <NavigationPane
              views={DASHBOARD_VIEWS}
              activeId={activeView.id}
              collapsed={collapsed}
              onToggleCollapse={() => setCollapsed((c) => !c)}
              onSelect={setActiveViewIndex}
            />

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "end",
                gap: "6px",
              }}
            >
              <span
                style={{
                  fontFamily: "monospace",
                  fontSize: 36,
                  fontWeight: 600,
                }}
              >
                {now.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </span>
              <span
                style={{
                  fontFamily: "monospace",
                  fontSize: 15,
                  color: "var(--subtle-text)",
                }}
              >
                {now.toLocaleDateString([], {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>

          <main
            style={{
              flex: 1,
              minWidth: 0,
              overflow: "auto",
            }}
          >
            {DASHBOARD_VIEWS.map((view, index) => {
              const Component = view.component;

              return (
                <div
                  key={view.id}
                  style={{
                    display: index === activeViewIndex ? "block" : "none",
                  }}
                >
                  <Component />
                </div>
              );
            })}
          </main>
        </div>
      </div>
    </FluentProvider>
  );
}
