import type { Metadata } from 'next';
import { RegisterScreen } from '@/features/auth';

export const metadata: Metadata = { title: 'Create an account' };

export default function RegisterPage() {
  return <RegisterScreen />;
}
