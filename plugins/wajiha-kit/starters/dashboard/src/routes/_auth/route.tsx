import { Outlet, createFileRoute } from '@tanstack/react-router';
import ServerError from '@/features/fallback/500';
import { AuthLayout } from '@/layout/auth';
import { requireGuest } from '@/shared/guards/route-guards';
import { reportError } from '@/shared/lib/monitoring';

function AuthShell() {
  return (
    <AuthLayout>
      <Outlet />
    </AuthLayout>
  );
}

export const Route = createFileRoute('/_auth')({
  beforeLoad: () => {
    requireGuest();
  },
  component: AuthShell,
  errorComponent: ServerError,
  onCatch: (error) => {
    void reportError(error, { boundary: 'auth' });
  },
});
