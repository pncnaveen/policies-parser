import {
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { AggregateUsersWithPoliciesUseCase } from '../../../../application/use-cases/aggregate-users-with-policies.use-case.js';
import { SearchPoliciesByUsernameUseCase } from '../../../../application/use-cases/search-policies-by-username.use-case.js';
import { UploadPoliciesUseCase } from '../../../../application/use-cases/upload-policies.use-case.js';
import { sendPoliciesApiError } from './policies-api-error.js';
import { parseAggregatePageQuery } from './parse-aggregate-page-query.js';

type UploadedFile = { buffer: Buffer; originalname: string };

@Controller('policies')
export class PoliciesController {
  constructor(
    private readonly uploadPolicies: UploadPoliciesUseCase,
    private readonly searchPolicies: SearchPoliciesByUsernameUseCase,
    private readonly aggregateUsers: AggregateUsersWithPoliciesUseCase,
  ) {}

  @Post('upload')
  @HttpCode(201)
  @UseInterceptors(AnyFilesInterceptor())
  async upload(
    @UploadedFiles() files: UploadedFile[] | undefined,
    @Res() res: Response,
  ): Promise<void> {
    const file = files?.[0];
    if (!file) {
      sendPoliciesApiError(res, 400, 'invalid file type');
      return;
    }
    try {
      const result = await this.uploadPolicies.execute(
        file.buffer,
        file.originalname,
      );
      if (!result.ok) {
        sendPoliciesApiError(res, 400, result.error);
        return;
      }
      res.status(201).type('text/plain').send(`${result.count} policies uploaded`);
    } catch {
      sendPoliciesApiError(res, 500, 'Internal server error');
    }
  }

  @Get('search')
  async search(
    @Query('username') username: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    if (username === undefined || username === '') {
      sendPoliciesApiError(res, 400, 'username is required');
      return;
    }
    try {
      const result = await this.searchPolicies.execute(username);
      if (result.status === 'user_not_found') {
        sendPoliciesApiError(res, 404, 'user not found');
        return;
      }
      res.status(200).json(result.policies);
    } catch {
      sendPoliciesApiError(res, 500, 'Internal server error');
    }
  }

  @Get('aggregate')
  async aggregate(
    @Query('page') page: string | undefined,
    @Query('limit') limit: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    const parsed = parseAggregatePageQuery(page, limit);
    if (!parsed.ok) {
      sendPoliciesApiError(res, 400, parsed.error);
      return;
    }
    try {
      const users = await this.aggregateUsers.execute({
        page: parsed.page,
        limit: parsed.limit,
      });
      res.status(200).json(users);
    } catch {
      sendPoliciesApiError(res, 500, 'Internal server error');
    }
  }
}