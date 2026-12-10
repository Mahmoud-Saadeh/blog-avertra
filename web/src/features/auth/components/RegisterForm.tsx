'use client';

import { registerSchema } from '@blog/shared';
import { FormAlert } from '@/components/form/FormAlert';
import { FormField } from '@/components/form/FormField';
import { SubmitButton } from '@/components/form/SubmitButton';
import { FieldGroup } from '@/components/ui/field';
import { useRegisterMutation } from '../api/auth-api';
import { useAuthForm } from '../hooks/use-auth-form';
import { useRedirectTarget } from '../hooks/use-redirect-target';
import { RedirectIfSignedIn } from './RedirectIfSignedIn';

/** Reads ?next= from the URL: render it inside <Suspense> (see RegisterScreen). */
export function RegisterForm() {
  const redirectTo = useRedirectTarget();
  const [register, { isLoading }] = useRegisterMutation();
  const { onSubmit, fieldErrors, formError } = useAuthForm({
    schema: registerSchema,
    fields: ['name', 'email', 'password'],
    submit: (values) => register(values),
    redirectTo,
    codeToField: { EMAIL_TAKEN: 'email' },
  });

  return (
    <RedirectIfSignedIn to={redirectTo}>
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          {formError && <FormAlert message={formError} />}
          <FormField
            label="Name"
            name="name"
            autoComplete="name"
            required
            error={fieldErrors.name}
          />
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
            autoComplete="new-password"
            required
            description="At least 8 characters, with a letter and a number."
            error={fieldErrors.password}
          />
          <SubmitButton pending={isLoading}>
            {isLoading ? 'Creating account…' : 'Create account'}
          </SubmitButton>
        </FieldGroup>
      </form>
    </RedirectIfSignedIn>
  );
}
