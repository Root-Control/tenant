import { IsString } from 'class-validator';

export class MarkMigratedDto {
  @IsString()
  user_id: string;

  @IsString()
  provider_user_id: string;
}
