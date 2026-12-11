import Link from 'next/link';
import { Suspense } from 'react';
import { AuthCard } from './AuthCard';
import { AuthFormSkeleton } from './AuthFormSkeleton';
import { AuthSwitchLink } from './AuthSwitchLink';
import { LoginForm } from './LoginForm';

/** Prerendered card; the parts that read ?next= render in the browser, behind <Suspense>. */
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
