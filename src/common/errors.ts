import { HttpException, HttpStatus } from '@nestjs/common';

export class AppError extends HttpException {
  constructor(
    message: string,
    code: string,
    statusCode: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
    userMessage?: string,
  ) {
    super(
      {
        error: message,
        code,
        message: userMessage || message,
      },
      statusCode,
    );
  }
}

export class ConflictError extends AppError {
  constructor(code: string, userMessage?: string) {
    super(
      'conflict',
      code,
      HttpStatus.CONFLICT,
      userMessage || 'El recurso ya existe',
    );
  }
}

export class NotFoundError extends AppError {
  constructor(code: string, userMessage?: string) {
    super(
      'not_found',
      code,
      HttpStatus.NOT_FOUND,
      userMessage || 'Recurso no encontrado',
    );
  }
}

export class UnauthorizedError extends AppError {
  constructor(code: string, userMessage?: string) {
    super(
      'invalid_credentials',
      code,
      HttpStatus.UNAUTHORIZED,
      userMessage || 'Credenciales inválidas',
    );
  }
}

