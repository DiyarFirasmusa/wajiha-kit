import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getErrorStatus } from '@/api/error/api-error';
import { useCan } from '@/shared/components/auth/can';
import { PERMS } from '@/shared/constants/permissions';
import { directionOf } from '@/shared/lib/i18n/languages';
import type { WarehouseDialogState } from '../../../hooks/form/use-warehouse-form-dialog';
import { useWarehouseDetail } from '../../../hooks/query/use-warehouse-detail';
import {
  useDeleteWarehouse,
  warehouseRecordKeys,
} from '../../../hooks/query/use-warehouse-mutations';
import type { WarehouseDetailTab } from '../types/types';

export function useWarehouseDetailPage(
  warehouseId: string,
  tab: WarehouseDetailTab,
) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const queryClient = useQueryClient();
  const query = useWarehouseDetail(warehouseId);
  const remove = useDeleteWarehouse();
  const [dialog, setDialog] = useState<WarehouseDialogState>({
    kind: 'closed',
  });
  const [isDeleteOpen, setDeleteOpen] = useState(false);

  const goToList = () => {
    void navigate({ to: '/warehouses' });
  };

  const goHome = () => {
    void navigate({ to: '/' });
  };

  const warehouse = query.data;
  const isNotFound = getErrorStatus(query.error) === 404;
  const subtitle =
    [warehouse?.code, warehouse?.address].filter(Boolean).join(' · ') || '—';

  return {
    dir: directionOf(i18n.language),
    tab,
    isNotFound,
    onHome: goHome,
    isTransit: warehouse?.isTransit === true,
    detailState: {
      isLoading: query.isLoading,
      // A 404 is a legitimate empty result, so it never reaches the error branch.
      isError: query.isError && !isNotFound,
      error: isNotFound ? undefined : query.error,
      data: query.data,
      onRetry: () => {
        void query.refetch();
      },
    },
    title: warehouse?.name || t('warehouses.detail.title'),
    subtitle,
    dialog,
    closeDialog: () => {
      setDialog({ kind: 'closed' });
    },
    canEdit: warehouse !== undefined && can(PERMS.warehouse.update),
    canDelete: warehouse !== undefined && can(PERMS.warehouse.delete),
    onTabChange: (next: WarehouseDetailTab) => {
      void navigate({
        to: '/warehouses/$warehouseId',
        params: { warehouseId },
        search: { tab: next },
      });
    },
    onBack: goToList,
    onEdit: () => {
      if (warehouse) {
        setDialog({ kind: 'edit', warehouseId: warehouse.id });
      }
    },
    deleteDialog: {
      open: isDeleteOpen,
      name: warehouse?.name ?? '',
      isPending: remove.isPending,
      onOpen: () => {
        setDeleteOpen(true);
      },
      onOpenChange: setDeleteOpen,
      onConfirm: () => {
        remove.mutate(warehouseId, {
          onSuccess: () => {
            setDeleteOpen(false);
            void navigate({ to: '/warehouses' }).then(() => {
              // Only now are they unwatched; earlier, removing them would
              // make this page fetch the deleted record again.
              for (const queryKey of warehouseRecordKeys(warehouseId)) {
                queryClient.removeQueries({ queryKey, type: 'inactive' });
              }
            });
          },
        });
      },
    },
  };
}
