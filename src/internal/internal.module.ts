import { Module } from '@nestjs/common';
import { InternalController } from './internal.controller';
import { NetworkContextGuard } from './guards/network-context.guard';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [UsersModule],
  controllers: [InternalController],
  // Guard es injectable; resolver viene desde TenancyModule (Global)
  providers: [NetworkContextGuard],
})
export class InternalModule {}
