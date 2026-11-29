import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DeliverDueEventsUseCase } from '../../../application/use-cases/deliver-due-events.use-case.js';

const TICK_MS = 60_000;

@Injectable()
export class EventDeliveryWorkerAdapter
  implements OnModuleInit, OnModuleDestroy
{
  private timer: ReturnType<typeof setInterval> | null = null;
  private tickInFlight = false;

  constructor(private readonly deliverDueEvents: DeliverDueEventsUseCase) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      void this.runTick();
    }, TICK_MS);
  }

  onModuleDestroy(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async runTick(): Promise<void> {
    if (this.tickInFlight) {
      return;
    }
    this.tickInFlight = true;
    try {
      await this.deliverDueEvents.execute();
    } finally {
      this.tickInFlight = false;
    }
  }
}