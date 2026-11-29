export type CpuUsageSample = {
  readonly usage: NodeJS.CpuUsage;
  readonly wallMs: number;
};

export function createCpuUsageSample(): CpuUsageSample {
  return { usage: process.cpuUsage(), wallMs: Date.now() };
}

/** Process CPU % over the wall-clock window between two samples (0–100+ on multi-core). */
export function processCpuUtilizationPercent(
  previous: CpuUsageSample,
  current: CpuUsageSample,
): number {
  const elapsedMs = current.wallMs - previous.wallMs;
  if (elapsedMs <= 0) {
    return 0;
  }
  const deltaUs =
    current.usage.user -
    previous.usage.user +
    (current.usage.system - previous.usage.system);
    
  return (deltaUs / 1000 / elapsedMs) * 100;
}

export const CPU_MONITOR_TICK_MS = 60_000;
export const CPU_MONITOR_THRESHOLD_PERCENT = 70;
export const CPU_MONITOR_EXIT_CODE = 1;