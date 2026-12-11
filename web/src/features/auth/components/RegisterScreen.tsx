import Link from 'next/link';
import { Suspense } from 'react';
import { AuthCard } from './AuthCard';
import { AuthFormSkeleton } from './AuthFormSkeleton';
import { AuthSwitchLink } from './AuthSwitchLink';
import { RegisterForm } from './RegisterForm';

/** Prerendered card; the parts that read ?next= render in the browser, behind <Suspense>. */
export function RegisterScreen() {
  return (
    <AuthCard
      title="Create an account"
      description="Sign up to publish and manage your own posts."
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
