import { useState } from "react";
import { Button, Tooltip } from "@fluentui/react-components";
import {
  Dismiss20Regular,
  Maximize20Regular,
  Pin20Filled,
  Pin20Regular,
  Subtract20Regular,
  WeatherMoon20Regular,
  WeatherSunny20Regular,
} from "@fluentui/react-icons";
import { getCurrentWindow } from "@tauri-apps/api/window";

interface TitleBarProps {
  title: string;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function TitleBar({ isDark, onToggleTheme }: TitleBarProps) {
  const [pinned, setPinned] = useState(false);

  const togglePin = async () => {
    const next = !pinned;
    await getCurrentWindow().setAlwaysOnTop(next);
    setPinned(next);
  };

  const captionStyle = {
    minWidth: 42,
    height: 36,
    borderRadius: 0,
  };

  return (
    <header
      data-tauri-drag-region
      style={{
        height: 40,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        boxShadow: "3px 0px 5px grey",
        flexShrink: 0,
      }}
    >
      <div
        data-tauri-drag-region
        style={{ display: "flex", alignItems: "center", gap: 10 }}
      >
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: 3,
            background: "var(--accent)",
            boxShadow: "0 0 10px var(--accent)",
          }}
        />
        <span
          style={{
            fontSize: 24,
            fontWeight: 600,
            fontStyle: "italic",
            letterSpacing: 0.2,
          }}
        >
          FluentDash
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center" }}>
        <Tooltip
          content={pinned ? "Unpin from top" : "Keep always on top"}
          relationship="label"
        >
          <Button
            appearance="subtle"
            size="small"
            icon={pinned ? <Pin20Filled /> : <Pin20Regular />}
            onClick={togglePin}
          />
        </Tooltip>

        <Tooltip
          content={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          relationship="label"
        >
          <Button
            appearance="subtle"
            size="small"
            icon={isDark ? <WeatherSunny20Regular /> : <WeatherMoon20Regular />}
            onClick={onToggleTheme}
          />
        </Tooltip>

        <Button
          appearance="subtle"
          icon={<Subtract20Regular />}
          style={captionStyle}
          onClick={() => getCurrentWindow().minimize()}
          aria-label="Minimize"
        />
        <Button
          appearance="subtle"
          icon={<Maximize20Regular />}
          style={captionStyle}
          onClick={() => getCurrentWindow().toggleMaximize()}
          aria-label="Maximize"
        />
        <Button
          appearance="subtle"
          icon={<Dismiss20Regular />}
          style={captionStyle}
          onClick={() => getCurrentWindow().close()}
          aria-label="Close"
        />
      </div>
    </header>
  );
}
