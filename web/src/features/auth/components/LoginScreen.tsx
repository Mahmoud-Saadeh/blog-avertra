import Link from 'next/link';
import { Suspense } from 'react';
import { AuthCard } from './AuthCard';
import { AuthFormSkeleton } from './AuthFormSkeleton';
import { AuthSwitchLink } from './AuthSwitchLink';
import { LoginForm } from './LoginForm';

/**
 * Static shell + client-rendered holes: the card is prerendered into the page's HTML; the
 * parts that read ?next= render in the browser, each behind its own <Suspense> fallback
 * (a skeleton for the form, the same link without ?next= for the footer).
 */
export function LoginScreen() {
  return (
    <AuthCard
      title="Sign in"
      description="Welcome back. Sign in to write and manage your posts."
      footer={
        <>
          No account yet?{' '}
          <Suspense
            fallback={
              <Link href="/register" className="font-medium underline">
                Create one
              </Link>
            }
          >
            <AuthSwitchLink href="/register">Create one</AuthSwitchLink>
          </Suspense>
        </>
      }
    >
      <Suspense fallback={<AuthFormSkeleton fields={2} />}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
