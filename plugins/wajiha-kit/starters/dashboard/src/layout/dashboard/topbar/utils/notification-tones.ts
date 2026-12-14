import type { BadgeTone } from '@/shared/components/table/data-badge';
import type { NotificationType } from '@/shared/types/api/notifications';

export const NOTIFICATION_TYPE_TONE: Record<NotificationType, BadgeTone> = {
  INFO: 'info',
  SUCCESS: 'success',
  WARNING: 'warning',
  DANGER: 'danger',
};
