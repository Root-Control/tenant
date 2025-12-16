import { Module } from '@nestjs/common';
import { InternalController } from './internal.controller';
import { UsersModule } from '../users/users.module';
import { InternalKeyGuard } from './guards/internal-key.guard';

@Module({
  imports: [UsersModule],
  controllers: [InternalController],
  providers: [InternalKeyGuard],
})
export class InternalModule {}
