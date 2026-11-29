import { Module } from '@nestjs/common';
import { CpuMonitorAdapter } from './cpu-monitor.adapter.js';

@Module({
  providers: [CpuMonitorAdapter],
})
export class MonitorModule {}