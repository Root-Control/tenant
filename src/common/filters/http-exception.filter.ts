import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    // If it's already our custom error format, return it as is
    if (
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'error' in exceptionResponse &&
      'code' in exceptionResponse
    ) {
      return response.status(status).json(exceptionResponse);
    }

    // Otherwise, format it consistently
    const message =
      typeof exceptionResponse === 'string'
        ? exceptionResponse
        : (exceptionResponse as any)?.message || 'Ocurrió un error';

    return response.status(status).json({
      error: exceptionResponse['error'] || 'error',
      code: exceptionResponse['code'] || 'UNKNOWN_ERROR',
      message: Array.isArray(message) ? message.join(', ') : message,
    });
  }
}

