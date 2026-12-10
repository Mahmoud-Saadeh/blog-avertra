'use client';

import type { SerializedError } from '@reduxjs/toolkit';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { type FormEvent, useState } from 'react';
import type { z } from 'zod';
import { apiError, errorMessage } from '@/lib/api-error';
import { type FieldErrors, serverFieldErrors, zodFieldErrors } from '@/lib/form-errors';

type SubmitResult<T> = { data?: T; error?: FetchBaseQueryError | SerializedError };

interface Options<S extends z.ZodType, T> {
  /** A shared zod schema: the form runs the same rules as the API. */
  schema: S;
  /** The form's field names, to put API validation errors on the right input. */
  fields: readonly string[];
  /** Calls the API, e.g. an RTK Query mutation trigger. */
  submit: (values: z.output<S>) => Promise<SubmitResult<T>>;
  onSuccess: (data: T) => void;
  /** Puts a known API error code on a field (e.g. EMAIL_TAKEN → email). */
  codeToField?: Record<string, string>;
}

/**
 * Submit flow for every form: validate the form data with the shared zod schema first,
 * then call the API and map its errors onto the fields, or onto the form as a whole.
 */
export function useSchemaForm<S extends z.ZodType, T>({
  schema,
  fields,
  submit,
  onSuccess,
  codeToField = {},
}: Options<S, T>) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = schema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setFieldErrors(zodFieldErrors(parsed.error));
      return;
    }
    setFieldErrors({});

    const { data, error } = await submit(parsed.data);
    if (!error) {
      onSuccess(data as T);
      return;
    }

    const body = apiError(error);
    const field = body && codeToField[body.code];
    if (body && field) {
      setFieldErrors({ [field]: body.message });
      return;
    }
    const { errors, rest } = serverFieldErrors(body?.details, fields);
    setFieldErrors(errors);
    if (rest.length > 0 || Object.keys(errors).length === 0) {
      setFormError(rest.length > 0 ? rest.join('. ') : errorMessage(error));
    }
  }

  return { onSubmit, fieldErrors, formError };
}
