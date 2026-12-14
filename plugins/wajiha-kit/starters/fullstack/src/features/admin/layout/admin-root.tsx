import { CSPProvider } from '@base-ui/react/csp-provider';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { Outlet, useNavigate, useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';
import { Toaster } from '@/shared/components/ui/toaster';
import { TooltipProvider } from '@/shared/components/ui/tooltip';
import type { Locale } from '@/shared/lib/i18n/languages';
import { onSessionExpired } from '../api/session-events';
import { endAdminSession } from './end-session';

/**
 * Everything the admin owns, mounted by its layout route: its QueryClient (the module singleton from
 * lib/query-client.ts, passed in by the route; the public site has none), the toast region, tooltips, and
 * the "session ended" listener that sends the user back to login. A 401 that came back before this mounted
 * (a loader's prefetch on a hard reload) is kept by session-events and delivered when the listener subscribes.
 */
export function AdminRoot({ locale, queryClient }: { locale: Locale; queryClient: QueryClient }) {
  const navigate = useNavigate();
  const router = useRouter();

  useEffect(
    () =>
      onSessionExpired(() => {
        // Read the page at the moment of the event, not at render time: a second 401 that arrives while
        // the login page is showing must not make the login page its own return address.
        const { pathname, href } = router.state.location;
        if (pathname.endsWith('/login')) {
          return;
        }
        endAdminSession({ queryClient, navigate, locale, redirect: href, reason: 'expired' });
      }),
    [locale, navigate, queryClient, router],
  );

  return (
    // disableStyleElements: Base UI would inject <style> elements, which style-src 'self' blocks (the
    // rules it needs are in src/shared/style/select.css).
    <CSPProvider disableStyleElements>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Outlet />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </CSPProvider>
  );
}
