import type { ZodType } from 'zod';
import { ZodError } from 'zod';
import { AppError, type AppErrorDetail } from './app-error';

export function toErrorDetails(error: ZodError): readonly AppErrorDetail[] {
  return error.issues.map((issue) => ({
    path: issue.path.map((segment) => String(segment)).join('.'),
    message: issue.message,
  }));
}

const toDetails = toErrorDetails;

/** Valide une entrée avec un schéma Zod partagé ; lève une `AppError` de validation sinon. */
export function parseWith<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      'Les données envoyées sont invalides.',
      toDetails(result.error),
    );
  }
  return result.data;
}

export { ZodError };
