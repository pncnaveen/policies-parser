import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  CPU_MONITOR_EXIT_CODE,
  CPU_MONITOR_THRESHOLD_PERCENT,
  CPU_MONITOR_TICK_MS,
  createCpuUsageSample,
  processCpuUtilizationPercent,
  type CpuUsageSample,
} from './process-cpu-percent.js';

@Injectable()
export class CpuMonitorAdapter implements OnModuleInit, OnModuleDestroy {
  private timer: ReturnType<typeof setInterval> | null = null;
  private previous: CpuUsageSample | null = null;

  onModuleInit(): void {
    this.previous = createCpuUsageSample();
    this.timer = setInterval(() => {
      this.sampleAndMaybeExit();
    }, CPU_MONITOR_TICK_MS);
  }

  onModuleDestroy(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private sampleAndMaybeExit(): void {
    const current = createCpuUsageSample();
    const prev = this.previous;
    if (prev === null) {
      this.previous = current;
      return;
    }
    const percent = processCpuUtilizationPercent(prev, current);
    this.previous = current;
    if (percent > CPU_MONITOR_THRESHOLD_PERCENT) {
      console.error(
        `[CpuMonitor] main-process CPU ${percent.toFixed(1)}% exceeds ${CPU_MONITOR_THRESHOLD_PERCENT}%; exiting`,
      );
      process.exit(CPU_MONITOR_EXIT_CODE);
    }
  }
}