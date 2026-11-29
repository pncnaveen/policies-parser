import { Injectable } from '@nestjs/common';
import type { UtcClockPort } from '../../../application/ports/outbound/utc-clock.port.js';

@Injectable()
export class SystemUtcClockAdapter implements UtcClockPort {
  now(): Date {
    return new Date();
  }
}