import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  Badge,
  Card,
  CardFooter,
  CardHeader,
  ProgressBar,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import {
  ArrowDownload20Regular,
  ArrowUpload20Regular,
  Desktop24Regular,
  DeveloperBoard24Regular,
  Globe24Regular,
  Pulse24Regular,
} from "@fluentui/react-icons";
import { Sparkline } from "../components/Sparkline";
import type { SystemMetrics } from "../types/dashboard";

const HISTORY_LEN = 60;

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
  },
  cardsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
    gap: "16px",
  },
  card: {
    padding: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    borderRadius: tokens.borderRadiusXLarge,
    background: "rgba(128, 128, 128, 0.1)",
  },
  iconBadge: {
    width: "36px",
    height: "36px",
    borderRadius: tokens.borderRadiusMedium,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(128, 128, 128, 0.12)",
  },
  cardTitle: {
    fontWeight: 600,
    fontSize: "15px",
  },
  cardSubtitle: {
    fontSize: "12px",
    color: "var(--subtle-text)",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    maxWidth: "220px",
  },
  kpiRow: {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: "12px",
  },
  kpiValue: {
    fontSize: "34px",
    fontWeight: 600,
    lineHeight: 1.1,
  },
  metaText: {
    fontSize: "12px",
    color: "var(--subtle-text)",
  },
  coreGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(76px, 1fr))",
    gap: "8px",
    width: "100%",
  },
  netSplit: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "12px",
  },
  netStatBox: {
    padding: "10px 12px",
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: "rgba(128, 128, 128, 0.08)",
  },
  footerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    fontSize: "12px",
    color: "var(--subtle-text)",
  },
});

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i >= 3 ? 1 : 0)} ${units[i]}`;
}

function formatRate(bytesPerSec: number): string {
  if (bytesPerSec < 1024) return `${bytesPerSec.toFixed(0)} B/s`;
  if (bytesPerSec < 1024 * 1024)
    return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
  return `${(bytesPerSec / (1024 * 1024)).toFixed(2)} MB/s`;
}

function formatUptime(secs: number): string {
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return `${d}d ${h}h ${m}m`;
}

export function SystemView() {
  const styles = useStyles();
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [cpuHistory, setCpuHistory] = useState(
    Array.from<number>({ length: HISTORY_LEN }).fill(0),
  );
  const [ramHistory, setRamHistory] = useState(
    Array.from<number>({ length: HISTORY_LEN }).fill(0),
  );
  const [gpuHistory, setGpuHistory] = useState(
    Array.from<number>({ length: HISTORY_LEN }).fill(0),
  );
  const [rxHistory, setRxHistory] = useState(
    Array.from<number>({ length: HISTORY_LEN }).fill(0),
  );
  const [txHistory, setTxHistory] = useState(
    Array.from<number>({ length: HISTORY_LEN }).fill(0),
  );

  useEffect(() => {
    let mounted = true;
    const poll = async () => {
      try {
        const data = await invoke<SystemMetrics>("get_system_metrics");
        if (!mounted) return;
        setMetrics(data);

        setCpuHistory((prev) => [
          ...prev.slice(-(HISTORY_LEN - 1)),
          data.globalCpuUsage,
        ]);

        const memPct =
          data.totalMemory > 0 ? (data.usedMemory / data.totalMemory) * 100 : 0;
        setRamHistory((prev) => [...prev.slice(-(HISTORY_LEN - 1)), memPct]);

        setGpuHistory((prev) => [
          ...prev.slice(-(HISTORY_LEN - 1)),
          data.gpus[0]?.usagePercent ?? 0,
        ]);

        setRxHistory((prev) => [
          ...prev.slice(-(HISTORY_LEN - 1)),
          data.netRxBytesPerSec / 1024,
        ]);
        setTxHistory((prev) => [
          ...prev.slice(-(HISTORY_LEN - 1)),
          data.netTxBytesPerSec / 1024,
        ]);
      } catch (err) {
        console.error("Failed to fetch metrics:", err);
      }
    };

    poll();
    const timer = setInterval(poll, 1000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  if (!metrics) {
    return (
      <div style={{ color: "var(--subtle-text)", padding: 24 }}>
        Initializing system telemetry...
      </div>
    );
  }

  const memPct =
    metrics.totalMemory > 0
      ? (metrics.usedMemory / metrics.totalMemory) * 100
      : 0;
  const swapPct =
    metrics.totalSwap > 0 ? (metrics.usedSwap / metrics.totalSwap) * 100 : 0;
  const maxRxKb = Math.max(...rxHistory);
  const maxTxKb = Math.max(...txHistory);

  const gpu = metrics.gpus[0];
  const vramPct =
    gpu?.totalVramBytes && gpu.totalVramBytes > 0
      ? ((gpu.usedVramBytes ?? 0) / gpu.totalVramBytes) * 100
      : 0;

  return (
    <div className={styles.root}>
      {/* Header strip */}
      <div className={styles.header}>
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>
            System Performance
          </h2>
          <div className={styles.metaText} style={{ marginTop: 2 }}>
            {metrics.hostname} • {metrics.osName} • Uptime{" "}
            {formatUptime(metrics.uptimeSecs)}
          </div>
        </div>
        <Badge appearance="tint" color="informative" size="large">
          Live • 1s interval
        </Badge>
      </div>

      {/* 4-Card Telemetry Grid */}
      <div className={styles.cardsGrid}>
        {/* CPU Stats Card */}
        <Card className={`${styles.card}`}>
          <CardHeader
            image={
              <div className={styles.iconBadge} style={{ color: "#60cdff" }}>
                <DeveloperBoard24Regular />
              </div>
            }
            header={<span className={styles.cardTitle}>CPU</span>}
            description={
              <div className={styles.cardSubtitle} title={metrics.cpuBrand}>
                {metrics.cpuBrand}
              </div>
            }
          />

          <div className={styles.kpiRow}>
            <span className={`${styles.kpiValue} tabular-nums`}>
              {metrics.globalCpuUsage.toFixed(1)}%
            </span>
            <span className={`${styles.metaText} tabular-nums`}>
              {metrics.physicalCores}C / {metrics.logicalCores}T
            </span>
          </div>

          <Sparkline data={cpuHistory} color="#60cdff" />

          <CardFooter style={{ padding: 0 }}>
            <div className={styles.coreGrid}>
              {metrics.coreUsages.map((usage, i) => (
                <div
                  key={i}
                  style={{ display: "flex", flexDirection: "column", gap: 3 }}
                >
                  <div
                    className="tabular-nums"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 11,
                      color: "var(--subtle-text)",
                    }}
                  >
                    <span>C{i}</span>
                    <span>{usage.toFixed(0)}%</span>
                  </div>
                  <ProgressBar value={usage / 100} thickness="medium" />
                </div>
              ))}
            </div>
          </CardFooter>
        </Card>

        {/* RAM Usage Card */}
        <Card className={`${styles.card}`}>
          <CardHeader
            image={
              <div className={styles.iconBadge} style={{ color: "#a890fe" }}>
                <Pulse24Regular />
              </div>
            }
            header={<span className={styles.cardTitle}>RAM Usage</span>}
            description={
              <span className={`${styles.cardSubtitle} tabular-nums`}>
                {formatBytes(metrics.usedMemory)} /{" "}
                {formatBytes(metrics.totalMemory)}
              </span>
            }
          />

          <div className={styles.kpiRow}>
            <span className={`${styles.kpiValue} tabular-nums`}>
              {memPct.toFixed(1)}%
            </span>
            <span className={`${styles.metaText} tabular-nums`}>
              Available: {formatBytes(metrics.availableMemory)}
            </span>
          </div>

          <ProgressBar
            value={memPct / 100}
            thickness="large"
            color={memPct > 88 ? "error" : "brand"}
          />

          <Sparkline data={ramHistory} color="#a890fe" />

          <CardFooter style={{ padding: 0 }}>
            <div className={`${styles.footerRow} tabular-nums`}>
              <span>
                Swap: {formatBytes(metrics.usedSwap)} /{" "}
                {formatBytes(metrics.totalSwap)}
              </span>
              <span>{swapPct.toFixed(0)}% used</span>
            </div>
          </CardFooter>
        </Card>

        {/* GPU Card */}
        <Card className={`${styles.card}`}>
          <CardHeader
            image={
              <div className={styles.iconBadge} style={{ color: "#f7b955" }}>
                <Desktop24Regular />
              </div>
            }
            header={<span className={styles.cardTitle}>GPU</span>}
            description={
              <div
                className={styles.cardSubtitle}
                title={gpu?.name ?? "No GPU telemetry"}
              >
                {gpu?.name ?? "Awaiting GPU telemetry"}
              </div>
            }
            action={
              <Badge appearance="tint" color={gpu ? "warning" : "subtle"}>
                {gpu?.temperatureC !== undefined
                  ? `${gpu.temperatureC.toFixed(0)}°C`
                  : gpu
                    ? "Active"
                    : "N/A"}
              </Badge>
            }
          />

          {gpu ? (
            <>
              <div className={styles.kpiRow}>
                <span className={`${styles.kpiValue} tabular-nums`}>
                  {gpu.usagePercent.toFixed(1)}%
                </span>
                <span className={`${styles.metaText} tabular-nums`}>
                  {gpu.clockMhz !== undefined
                    ? `${gpu.clockMhz} MHz`
                    : "Core Load"}
                </span>
              </div>

              {gpu.totalVramBytes ? (
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 4 }}
                >
                  <div className={`${styles.footerRow} tabular-nums`}>
                    <span>VRAM</span>
                    <span>
                      {formatBytes(gpu.usedVramBytes ?? 0)} /{" "}
                      {formatBytes(gpu.totalVramBytes)}
                    </span>
                  </div>
                  <ProgressBar value={vramPct / 100} thickness="medium" />
                </div>
              ) : null}

              <Sparkline data={gpuHistory} color="#f7b955" />

              <CardFooter style={{ padding: 0 }}>
                <div className={`${styles.footerRow} tabular-nums`}>
                  <span>Graphics Utilization</span>
                  <span>
                    {vramPct > 0 ? `${vramPct.toFixed(0)}% VRAM` : "Live"}
                  </span>
                </div>
              </CardFooter>
            </>
          ) : (
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div className={styles.kpiRow}>
                <span
                  className={`${styles.kpiValue} tabular-nums`}
                  style={{ color: "var(--subtle-text)" }}
                >
                  --%
                </span>
                <span className={styles.metaText}>No GPU field in payload</span>
              </div>
              <Sparkline data={gpuHistory} color="#f7b955" />
              <CardFooter style={{ padding: 0 }}>
                <div className={styles.footerRow}>
                  <span>
                    Return `gpu` from `get_system_metrics` to populate
                  </span>
                </div>
              </CardFooter>
            </div>
          )}
        </Card>

        {/* Network Card */}
        <Card className={`${styles.card}`}>
          <CardHeader
            image={
              <div className={styles.iconBadge} style={{ color: "#6ccb5f" }}>
                <Globe24Regular />
              </div>
            }
            header={<span className={styles.cardTitle}>Network</span>}
            description={
              <span className={styles.cardSubtitle}>All Interfaces</span>
            }
          />

          <div className={`${styles.netSplit} tabular-nums`}>
            <div className={styles.netStatBox}>
              <div
                className={styles.metaText}
                style={{ display: "flex", alignItems: "center", gap: 4 }}
              >
                <ArrowDownload20Regular /> Download
              </div>
              <div style={{ fontSize: 22, fontWeight: 600, marginTop: 4 }}>
                {formatRate(metrics.netRxBytesPerSec)}
              </div>
            </div>
            <div className={styles.netStatBox}>
              <div
                className={styles.metaText}
                style={{ display: "flex", alignItems: "center", gap: 4 }}
              >
                <ArrowUpload20Regular /> Upload
              </div>
              <div style={{ fontSize: 22, fontWeight: 600, marginTop: 4 }}>
                {formatRate(metrics.netTxBytesPerSec)}
              </div>
            </div>
          </div>

          <Sparkline
            data={rxHistory}
            max={Math.max(maxRxKb, maxTxKb)}
            color="#6ccb5f"
          />
          <Sparkline
            data={txHistory}
            max={Math.max(maxRxKb, maxTxKb)}
            color="#6ccb5f55"
          />

          <CardFooter style={{ padding: 0 }}>
            <div className={`${styles.footerRow} tabular-nums`}>
              <span>Peak download: {formatRate(maxRxKb * 1024)}</span>
              <span>Peak upload: {formatRate(maxTxKb * 1024)}</span>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
