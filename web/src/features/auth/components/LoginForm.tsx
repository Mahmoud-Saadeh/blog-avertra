'use client';

import { loginSchema } from '@blog/shared';
import { useRouter } from 'next/navigation';
import { FormAlert } from '@/components/form/FormAlert';
import { FormField } from '@/components/form/FormField';
import { SubmitButton } from '@/components/form/SubmitButton';
import { FieldGroup } from '@/components/ui/field';
import { useSchemaForm } from '@/hooks/use-schema-form';
import { useLoginMutation } from '../api/auth-api';
import { useRedirectTarget } from '../hooks/use-redirect-target';
import { RedirectIfSignedIn } from './RedirectIfSignedIn';

/** Reads ?next= from the URL: render it inside <Suspense> (see LoginScreen). */
export function LoginForm() {
  const router = useRouter();
  const redirectTo = useRedirectTarget();
  const [login, { isLoading }] = useLoginMutation();
  const { onSubmit, fieldErrors, formError } = useSchemaForm({
    schema: loginSchema,
    fields: ['email', 'password'],
    submit: (values) => login(values),
    onSuccess: () => router.replace(redirectTo),
  });

  return (
    <RedirectIfSignedIn to={redirectTo}>
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          {formError && <FormAlert message={formError} />}
          <FormField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            error={fieldErrors.email}
          />
          <FormField
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            error={fieldErrors.password}
          />
          <SubmitButton pending={isLoading}>{isLoading ? 'Signing in…' : 'Sign in'}</SubmitButton>
        </FieldGroup>
      </form>
    </RedirectIfSignedIn>
  );
}
