import {
  Controller,
  HttpCode,
  Post,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { UploadPoliciesUseCase } from '../../../../application/use-cases/upload-policies.use-case.js';

type UploadedFile = { buffer: Buffer; originalname: string };

@Controller('policies')
export class PoliciesUploadController {
  constructor(private readonly uploadPolicies: UploadPoliciesUseCase) {}

  @Post('upload')
  @HttpCode(201)
  @UseInterceptors(AnyFilesInterceptor())
  async upload(
    @UploadedFiles() files: UploadedFile[] | undefined,
    @Res() res: Response,
  ): Promise<void> {
    const file = files?.[0];
    if (!file) {
      res.status(400).type('text/plain').send('invalid file type');
      return;
    }
    try {
      const result = await this.uploadPolicies.execute(
        file.buffer,
        file.originalname,
      );
      if (!result.ok) {
        res.status(400).type('text/plain').send(result.error);
        return;
      }
      res.status(201).type('text/plain').send(`${result.count} policies uploaded`);
    } catch {
      res.status(500).type('text/plain').send('upload failed');
    }
  }
}