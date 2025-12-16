import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { PasswordCheckDto } from './dto/password-check.dto';
import { JwtAuthGuard } from './guards/jwt.guard';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto.email, loginDto.password);
  }

  @Post('password-check')
  @HttpCode(HttpStatus.OK)
  async passwordCheck(
    @Body() passwordCheckDto: PasswordCheckDto,
    @Request() req,
  ) {
    const origin = req.headers.origin || req.headers.referer || 'unknown';
    const url = req.url;
    const body = {
      email: passwordCheckDto.email,
      password: '***REDACTED***', // Never log passwords
    };

    this.logger.log(
      `[PASSWORD_CHECK] URL: ${url} | Origin: ${origin} | Body: ${JSON.stringify(body)}`,
    );

    return this.authService.passwordCheck(
      passwordCheckDto.email,
      passwordCheckDto.password,
    );
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(@Request() req) {
    return req.user;
  }
}
