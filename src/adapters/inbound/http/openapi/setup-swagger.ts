import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const setupSwagger = (app: INestApplication): void => {
  const config = new DocumentBuilder()
    .setTitle('Policies Parser')
    .setDescription(
      'CAP HTTP API (no global route prefix). Upload success is plain text; policies endpoint failures use `{ error, status }`; message endpoint uses `{ message, status }`. See api-surface.md.',
    )
    .setVersion('1.0')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document, {
    jsonDocumentUrl: 'api/openapi.json',
  });
};