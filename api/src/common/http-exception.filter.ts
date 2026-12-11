import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ApiErrorBody } from '@blog/shared';
import type { Request, Response } from 'express';
import { isRecordNotFound, isUniqueViolation } from './prisma-errors.js';

interface HttpExceptionBody {
  message?: string | string[];
  code?: string;
  details?: string[];
}

/**
 * Every error leaves as { error: { statusCode, code, message, details? } }. HttpExceptions keep
 * their status; anything else is logged once here and answered with a generic 500.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const body = this.toErrorBody(exception);

    const route = `${request.method} ${request.originalUrl}`;
    if (!(exception instanceof HttpException)) {
      this.logger.error(
        `${route} failed`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else if (body.error.statusCode >= 500) {
      // Deliberate (e.g. /ready while the database is down): one line, no stack.
      this.logger.warn(`${route} → ${body.error.statusCode} ${body.error.message}`);
    }

    response.status(body.error.statusCode).json(body);
  }

  private toErrorBody(exception: unknown): ApiErrorBody {
    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }

    // Safety net for Prisma errors a service didn't translate.
    if (isUniqueViolation(exception)) {
      return errorBody(HttpStatus.CONFLICT, 'CONFLICT', 'Resource already exists');
    }
    if (isRecordNotFound(exception)) {
      return errorBody(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Resource not found');
    }

    return errorBody(HttpStatus.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
  }

  private fromHttpException(exception: HttpException): ApiErrorBody {
    const statusCode = exception.getStatus();
    const raw = exception.getResponse();
    const res: HttpExceptionBody = typeof raw === 'string' ? { message: raw } : raw;

    // Validation errors arrive as a list, e.g. ["title: Too small: expected ..."].
    if (Array.isArray(res.message)) {
      return errorBody(
        statusCode,
        res.code ?? 'VALIDATION_ERROR',
        'Validation failed',
        res.message,
      );
    }

    const message = res.message ?? exception.message;
    return errorBody(statusCode, res.code ?? statusCodeName(statusCode), message, res.details);
  }
}

function errorBody(
  statusCode: number,
  code: string,
  message: string,
  details?: string[],
): ApiErrorBody {
  return { error: { statusCode, code, message, ...(details && { details }) } };
}

// 404 → "NOT_FOUND", 429 → "TOO_MANY_REQUESTS", using Nest's HttpStatus enum names.
function statusCodeName(statusCode: number): string {
  const name = (HttpStatus as Record<number, string | undefined>)[statusCode];
  return name ?? 'ERROR';
}
