import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { GqlArgumentsHost, GqlContextType } from '@nestjs/graphql';
import { GraphQLError } from 'graphql';
import { Response } from 'express';
import { PinoLogger } from 'nestjs-pino';
import { DomainError } from '../errors/domain.errors';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(GlobalExceptionFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const status = this.resolveStatus(exception);
    const message = this.resolveMessage(exception);
    const code =
      exception instanceof DomainError ? exception.code : 'INTERNAL_ERROR';

    this.logger.error(
      {
        err: exception,
        code,
        status,
      },
      'Unhandled exception',
    );

    if (host.getType<GqlContextType>() === 'graphql') {
      GqlArgumentsHost.create(host);
      throw new GraphQLError(message, {
        extensions: {
          code,
          status,
        },
      });
    }

    const response = host.switchToHttp().getResponse<Response>();
    response.status(status).json({
      statusCode: status,
      code,
      message,
      timestamp: new Date().toISOString(),
    });
  }

  private resolveStatus(exception: unknown): number {
    if (exception instanceof HttpException) {
      return exception.getStatus();
    }
    if (exception instanceof DomainError) {
      switch (exception.code) {
        case 'NETWORK_ERROR':
          return HttpStatus.BAD_GATEWAY;
        case 'XML_PARSE_ERROR':
        case 'TRANSFORMATION_ERROR':
          return HttpStatus.UNPROCESSABLE_ENTITY;
        case 'PERSISTENCE_ERROR':
          return HttpStatus.SERVICE_UNAVAILABLE;
        default:
          return HttpStatus.INTERNAL_SERVER_ERROR;
      }
    }
    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private resolveMessage(exception: unknown): string {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      if (typeof response === 'string') {
        return response;
      }
      if (
        typeof response === 'object' &&
        response !== null &&
        'message' in response
      ) {
        const message = (response as { message: string | string[] }).message;
        return Array.isArray(message) ? message.join(', ') : message;
      }
    }
    if (exception instanceof Error) {
      return exception.message;
    }
    return 'Unexpected error';
  }
}
