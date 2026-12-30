import type { ComponentType, ReactNode } from "react";

export interface DiskMetric {
  name: string;
  mountPoint: string;
  fileSystem: string;
  kind: string;
  totalBytes: number;
  availableBytes: number;
}

export interface ProcessMetric {
  pid: number;
  name: string;
  cpuUsage: number;
  memoryBytes: number;
}

export interface GpuMetric {
  name: string;
  usagePercent: number;
  usedVramBytes: number;
  totalVramBytes: number;
  temperatureC: number;
  clockMhz: number;
}

export interface SystemMetrics {
  hostname: string;
  osName: string;
  uptimeSecs: number;
  cpuBrand: string;
  physicalCores: number;
  logicalCores: number;
  globalCpuUsage: number;
  cpuFrequencyMhz: number;
  coreUsages: number[];
  totalMemory: number;
  usedMemory: number;
  availableMemory: number;
  totalSwap: number;
  usedSwap: number;
  netRxBytesPerSec: number;
  netTxBytesPerSec: number;
  disks: DiskMetric[];
  topProcesses: ProcessMetric[];
  gpus: GpuMetric[];
}

export interface DashboardViewDefinition {
  id: string;
  label: string;
  subtitle: string;
  icon: ReactNode;
  activeIcon: ReactNode;
  component: ComponentType;
}
