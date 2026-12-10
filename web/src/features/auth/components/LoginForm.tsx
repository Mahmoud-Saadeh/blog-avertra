'use client';

import { loginSchema } from '@blog/shared';
import { FormAlert } from '@/components/form/FormAlert';
import { FormField } from '@/components/form/FormField';
import { SubmitButton } from '@/components/form/SubmitButton';
import { FieldGroup } from '@/components/ui/field';
import { useLoginMutation } from '../api/auth-api';
import { useAuthForm } from '../hooks/use-auth-form';
import { useRedirectTarget } from '../hooks/use-redirect-target';
import { RedirectIfSignedIn } from './RedirectIfSignedIn';

/** Reads ?next= from the URL: render it inside <Suspense> (see LoginScreen). */
export function LoginForm() {
  const redirectTo = useRedirectTarget();
  const [login, { isLoading }] = useLoginMutation();
  const { onSubmit, fieldErrors, formError } = useAuthForm({
    schema: loginSchema,
    fields: ['email', 'password'],
    submit: (values) => login(values),
    redirectTo,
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
