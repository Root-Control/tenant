import { Global, Module } from '@nestjs/common';
import { TenantConfigResolver } from './tenant-config.resolver';
import { TenantMongooseRegistry } from './tenant-mongoose-registry';

@Global()
@Module({
  providers: [TenantConfigResolver, TenantMongooseRegistry],
  exports: [TenantConfigResolver, TenantMongooseRegistry],
})
export class TenancyModule {}

