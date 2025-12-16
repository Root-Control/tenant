import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersModule } from '../users/users.module';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const secret =
          configService.get<string>('DB_REGNUM_JWT_SECRET') ||
          configService.get<string>('JWT_SECRET');
        const expiresIn =
          configService.get<string>('DB_REGNUM_JWT_EXPIRES_IN') ||
          configService.get<string>('JWT_EXPIRES_IN', '1d');

        if (!secret) {
          throw new Error(
            'JWT_SECRET is required. Set DB_REGNUM_JWT_SECRET or JWT_SECRET',
          );
        }

        return {
          secret,
          signOptions: {
            expiresIn: expiresIn as any,
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}

