import { ApiProperty } from '@nestjs/swagger';

export class PostMessageDto {
  @ApiProperty({
    example: 'Policy renewal reminder',
    description: 'Non-empty trimmed text; whitespace-only is invalid',
  })
  message!: string;

  @ApiProperty({
    example: '2030-06-15',
    description: 'UTC schedule date YYYY-MM-DD',
  })
  date!: string;

  @ApiProperty({
    example: '14:30',
    description: 'UTC schedule time HH:mm (no seconds)',
  })
  time!: string;
}
