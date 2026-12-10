import Link from 'next/link';
import { Suspense } from 'react';
import { AuthCard } from './AuthCard';
import { AuthFormSkeleton } from './AuthFormSkeleton';
import { AuthSwitchLink } from './AuthSwitchLink';
import { RegisterForm } from './RegisterForm';

/**
 * Static shell + client-rendered holes: the card is prerendered into the page's HTML; the
 * parts that read ?next= render in the browser, each behind its own <Suspense> fallback
 * (a skeleton for the form, the same link without ?next= for the footer).
 */
export function RegisterScreen() {
  return (
    <AuthCard
      title="Create an account"
      description="Sign up to publish posts and join the discussion."
      footer={
        <>
          Already have an account?{' '}
          <Suspense
            fallback={
              <Link href="/login" className="font-medium underline">
                Sign in
              </Link>
            }
          >
            <AuthSwitchLink href="/login">Sign in</AuthSwitchLink>
          </Suspense>
        </>
      }
    >
      <Suspense fallback={<AuthFormSkeleton fields={3} />}>
        <RegisterForm />
      </Suspense>
    </AuthCard>
  );
}
