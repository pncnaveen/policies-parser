import { ApiProperty } from '@nestjs/swagger';

export class PolicyResponseItemDto {
  @ApiProperty({ example: 'POL-1001' })
  policyNumber!: string;

  @ApiProperty({ example: '2024-01-01', description: 'Calendar date YYYY-MM-DD' })
  policyStartDate!: string;

  @ApiProperty({ example: '2025-12-31', description: 'Calendar date YYYY-MM-DD' })
  policyEndDate!: string;

  @ApiProperty({ example: 'Auto' })
  categoryName!: string;

  @ApiProperty({ example: 'Acme Insurance' })
  companyName!: string;

  @ApiProperty({
    example: 'Jane',
    description: 'Maps from stored User firstname; case-sensitive in search',
  })
  username!: string;
}

export class UserAggregateItemDto {
  @ApiProperty({ example: 'Jane' })
  username!: string;

  @ApiProperty({ example: '1990-05-15' })
  dob!: string;

  @ApiProperty({ example: '123 Main St', nullable: true })
  address!: string | null;

  @ApiProperty({ example: '555-0100', nullable: true })
  phoneNumber!: string | null;

  @ApiProperty({ example: 'CA', nullable: true })
  state!: string | null;

  @ApiProperty({ example: '90210', nullable: true })
  zipCode!: string | null;

  @ApiProperty({ example: 'jane@example.com', nullable: true })
  email!: string | null;

  @ApiProperty({ example: 'F', nullable: true, description: 'Blank stored gender → null' })
  gender!: string | null;

  @ApiProperty({ example: 'standard', nullable: true })
  userType!: string | null;

  @ApiProperty({ example: 'Agent Smith' })
  agentName!: string;

  @ApiProperty({ example: 'Corporate Account' })
  accountName!: string;

  @ApiProperty({ example: 3 })
  count!: number;

  @ApiProperty({ type: [PolicyResponseItemDto] })
  policies!: PolicyResponseItemDto[];
}

export class UserAggregatePageResponseDto {
  @ApiProperty({ type: [UserAggregateItemDto] })
  items!: UserAggregateItemDto[];

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 50 })
  limit!: number;

  @ApiProperty({ example: 1198 })
  total!: number;
}