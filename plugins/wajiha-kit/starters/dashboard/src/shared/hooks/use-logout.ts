import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { cancelPendingRefresh } from '@/api/auth/refresh-token';
import { postSessionMessage } from '@/api/auth/session-sync';
import { env } from '@/env';
import { authService } from '@/shared/services/auth.service';
import { useAuthStore } from '@/shared/store/auth-store';

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return async () => {
    const { refreshToken, accessToken, clear } = useAuthStore.getState();

    // Clear the session locally first: the user's own device must not
    // depend on the network to be signed out, and a pending refresh must
    // never be allowed to resolve into a session that was just cleared.
    cancelPendingRefresh();
    clear();
    // The other tabs of this app sign out too (see bootstrapSession).
    postSessionMessage({ type: 'signed-out' });

    // Best-effort, bounded server-side revocation — errors and timeouts
    // are ignored, the local sign-out already happened above. The access
    // token is passed explicitly since the store no longer holds one.
    // Fired before navigation so a failed navigate can never skip it.
    if (refreshToken || env.VITE_AUTH_REFRESH === 'cookie') {
      authService.logout(refreshToken, accessToken).catch(() => {
        // no-op
      });
    }

    try {
      await router.navigate({ to: '/login', replace: true });
    } catch {
      // A failed client-side navigation must not leave the signed-out user
      // on a guarded page: fall back to a full load of the login route.
      window.location.assign('/login');
    } finally {
      // Cache clears after navigate so no guarded page refetches without a token.
      queryClient.clear();
    }
  };
}
