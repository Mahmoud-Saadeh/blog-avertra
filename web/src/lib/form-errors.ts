import { z } from 'zod';

export type FieldErrors = Partial<Record<string, string>>;

export function zodFieldErrors(error: z.ZodError): FieldErrors {
  const { fieldErrors } = z.flattenError(error) as { fieldErrors: Record<string, string[]> };
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field, messages]) => [field, messages[0]]),
  );
}

/** Maps the API's "field: message" details onto known fields; the rest stay form-level. */
export function serverFieldErrors(details: string[] = [], fields: readonly string[]) {
  const errors: FieldErrors = {};
  const rest: string[] = [];
  for (const detail of details) {
    const separator = detail.indexOf(': ');
    const field = detail.slice(0, separator);
    if (separator > 0 && fields.includes(field) && !errors[field]) {
      errors[field] = detail.slice(separator + 2);
    } else {
      rest.push(detail);
    }
  }
  return { errors, rest };
}
