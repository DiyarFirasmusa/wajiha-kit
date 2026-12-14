import { useAppErrorStore } from '@/shared/store/app-error-store';
import { useAuthStore } from '@/shared/store/auth-store';
import { usePermissionStore } from '@/shared/store/permission-store';
import { useSidebarStore } from '@/shared/store/sidebar-store';

/** Return every persisted Zustand store to its initial state. */
export function resetStores(): void {
  useAuthStore.getState().clear();
  usePermissionStore.getState().clear();
  useAppErrorStore.getState().clear();
  useSidebarStore.getState().setCollapsed(false);
}
