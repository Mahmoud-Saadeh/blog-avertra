'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import type { z } from 'zod';
import { apiError, errorMessage } from '@/lib/api-error';
import { type FieldErrors, serverFieldErrors, zodFieldErrors } from '@/lib/form-errors';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { SerializedError } from '@reduxjs/toolkit';

type SubmitResult = { error?: FetchBaseQueryError | SerializedError };

interface Options<S extends z.ZodType> {
  schema: S;
  fields: readonly string[];
  submit: (values: z.output<S>) => Promise<SubmitResult>;
  /** Where to go once signed in. */
  redirectTo: string;
  /** Puts a known API error code on a field (e.g. EMAIL_TAKEN → email). */
  codeToField?: Record<string, string>;
}

/**
 * Submit flow shared by the sign-in and sign-up forms: validate with the shared zod
 * schema first, then call the API and map its errors onto the fields or the form.
 */
export function useAuthForm<S extends z.ZodType>({
  schema,
  fields,
  submit,
  redirectTo,
  codeToField = {},
}: Options<S>) {
  const router = useRouter();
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

    const { error } = await submit(parsed.data);
    if (!error) {
      router.replace(redirectTo);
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
