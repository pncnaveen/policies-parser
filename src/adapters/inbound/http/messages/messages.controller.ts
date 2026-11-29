import { Body, Controller, HttpCode, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AcceptMessageUseCase } from '../../../../application/use-cases/accept-message.use-case.js';
import {
  MESSAGES_INTERNAL_ERROR,
  MESSAGES_INVALID,
  MESSAGES_PAST,
  MESSAGES_SUCCESS,
  sendMessagesApiResponse,
} from './messages-api-response.js';

type MessageBody = {
  message?: unknown;
  date?: unknown;
  time?: unknown;
};

@Controller()
export class MessagesController {
  constructor(private readonly acceptMessage: AcceptMessageUseCase) {}

  @Post('message')
  @HttpCode(200)
  async postMessage(
    @Body() body: MessageBody,
    @Res() res: Response,
  ): Promise<void> {
    try {
      const result = await this.acceptMessage.execute(body);
      if (result.outcome === 'invalid') {
        sendMessagesApiResponse(res, 400, MESSAGES_INVALID);
        return;
      }
      if (result.outcome === 'past') {
        sendMessagesApiResponse(res, 400, MESSAGES_PAST);
        return;
      }
      sendMessagesApiResponse(res, 200, MESSAGES_SUCCESS);
    } catch {
      sendMessagesApiResponse(res, 500, MESSAGES_INTERNAL_ERROR);
    }
  }
}