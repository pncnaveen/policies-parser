import { Body, Controller, HttpCode, Post, Res } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { PostMessageDto } from '../openapi/messages-api.dto.js';
import {
  messagePost201,
  messagePost400,
  messagePost500,
} from '../openapi/swagger-response.helpers.js';
import { AcceptMessageUseCase } from '../../../../application/use-cases/accept-message.use-case.js';
import {
  MESSAGES_INTERNAL_ERROR,
  MESSAGES_INVALID,
  MESSAGES_PAST,
  MESSAGES_SUCCESS,
  sendMessagesApiResponse,
} from './messages-api-response.js';

@ApiTags('messages')
@Controller()
export class MessagesController {
  constructor(private readonly acceptMessage: AcceptMessageUseCase) {}

  @Post('message')
  @HttpCode(201)
  @ApiOperation({
    summary: 'Schedule a message for future delivery',
    description:
      'UTC minute schedule. Accept creates pending Event only; Messages row written by delivery worker.',
  })
  @ApiBody({ type: PostMessageDto })
  @ApiResponse(messagePost201())
  @ApiResponse(messagePost400())
  @ApiResponse(messagePost500())
  async postMessage(
    @Body() body: PostMessageDto,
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
      sendMessagesApiResponse(res, 201, MESSAGES_SUCCESS);
    } catch {
      sendMessagesApiResponse(res, 500, MESSAGES_INTERNAL_ERROR);
    }
  }
}