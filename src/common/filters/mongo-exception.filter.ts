import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { MongoError } from 'mongodb';

@Catch(MongoError)
export class MongoExceptionFilter implements ExceptionFilter {
  catch(exception: MongoError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    // Handle duplicate key error (E11000)
    if (exception.code === 11000) {
      const error = exception as any;
      const keyPattern = error.keyPattern || {};
      const field = Object.keys(keyPattern)[0] || 'field';
      const message = field === 'email' || field?.includes('email')
        ? 'Este email ya está registrado'
        : field === 'username' || field?.includes('username')
        ? 'Este nombre de usuario ya está en uso'
        : 'Ya existe un registro con estos datos';

      return response.status(HttpStatus.CONFLICT).json({
        error: 'conflict',
        code: 'USER_EXISTS',
        message,
      });
    }

    // Handle validation errors
    if (exception.name === 'ValidationError') {
      return response.status(HttpStatus.BAD_REQUEST).json({
        error: 'validation_error',
        code: 'VALIDATION_FAILED',
        message: 'Los datos proporcionados no son válidos',
      });
    }

    // Generic MongoDB error
    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: 'database_error',
      code: 'DATABASE_ERROR',
      message: 'Ocurrió un error al procesar la solicitud',
    });
  }
}

