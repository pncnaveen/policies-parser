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
import {
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  PolicyResponseItemDto,
  UserAggregatePageResponseDto,
} from '../openapi/policies-api.dto.js';
import {
  policiesAggregate400,
  policiesAggregate500,
  policiesSearch400,
  policiesSearch404,
  policiesSearch500,
  policiesUpload400,
  policiesUpload500,
} from '../openapi/swagger-response.helpers.js';
import { AggregateUsersWithPoliciesUseCase } from '../../../../application/use-cases/aggregate-users-with-policies.use-case.js';
import { SearchPoliciesByUsernameUseCase } from '../../../../application/use-cases/search-policies-by-username.use-case.js';
import { UploadPoliciesUseCase } from '../../../../application/use-cases/upload-policies.use-case.js';
import { sendPoliciesApiError } from './policies-api-error.js';
import { parseAggregatePageQuery } from './parse-aggregate-page-query.js';

type UploadedFile = { buffer: Buffer; originalname: string };

@ApiTags('policies')
@Controller('policies')
export class PoliciesController {
  constructor(
    private readonly uploadPolicies: UploadPoliciesUseCase,
    private readonly searchPolicies: SearchPoliciesByUsernameUseCase,
    private readonly aggregateUsers: AggregateUsersWithPoliciesUseCase,
  ) {}

  @Post('upload')
  @HttpCode(201)
  @ApiOperation({
    summary: 'Upload policy file',
    description:
      'Multipart form with one file; field name and filename arbitrary. Extensions .csv, .tsv, .xlsx (case-insensitive). Worker-thread parse, validate, persist.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Any multipart field name',
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Plain text upload count',
    content: {
      'text/plain': {
        schema: { type: 'string', example: '1198 policies uploaded' },
      },
    },
  })
  @ApiResponse(policiesUpload400())
  @ApiResponse(policiesUpload500())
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
  @ApiOperation({
    summary: 'Search policies by username',
    description: 'Case-sensitive username. Unknown user → 404. Known user, zero policies → 200 [].',
  })
  @ApiQuery({
    name: 'username',
    required: true,
    description: 'Username (stored as User firstname)',
    example: 'Jane',
  })
  @ApiOkResponse({ type: PolicyResponseItemDto, isArray: true })
  @ApiResponse(policiesSearch400())
  @ApiResponse(policiesSearch404())
  @ApiResponse(policiesSearch500())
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
  @ApiOperation({
    summary: 'Paginated users with nested policies',
    description: 'page default 1; limit default 50, max 200.',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 50 })
  @ApiOkResponse({ type: UserAggregatePageResponseDto })
  @ApiResponse(policiesAggregate400())
  @ApiResponse(policiesAggregate500())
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