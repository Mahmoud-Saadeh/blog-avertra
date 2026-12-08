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
 * Turns every error into one response shape: { error: { statusCode, code, message, details? } }.
 *
 * Order matters: HttpExceptions (thrown by services, validation, guards, the
 * throttler, the body parser) keep their status. Only errors nobody handled
 * become a 500, which is logged once here and answered with a generic message
 * so internals never reach the client.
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
      // A bug or an outage nobody handled: full stack, once.
      this.logger.error(
        `${route} failed`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else if (body.error.statusCode >= 500) {
      // Thrown on purpose (e.g. /ready while the database is down): one line, no stack,
      // so a failing probe doesn't flood the logs.
      this.logger.warn(`${route} → ${body.error.statusCode} ${body.error.message}`);
    }

    response.status(body.error.statusCode).json(body);
  }

  private toErrorBody(exception: unknown): ApiErrorBody {
    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }

    // Safety net: services should translate these themselves with a precise
    // message (e.g. "Email already registered"), but a missed case must not be a 500.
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
    // A thrower can set a precise code and details:
    // new ConflictException({ message, code: 'EMAIL_TAKEN' }).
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
