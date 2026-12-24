import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { qk } from '@/shared/constants/query-keys';
import { fetchAuditLog } from '@/shared/services/audit-log.service';
import type { AuditLogResponse } from '@/shared/types/api/audit';
import type { AuditEntity } from '@/shared/types/api/enums';

export const AUDIT_LOG_PAGE_SIZE = 20;

interface UseAuditLogOptions {
  entity: AuditEntity;
  entityId?: string;
  enabled: boolean;
}

/** The change log of one record (or a whole entity type), newest first, one page per "show more". */
export function useAuditLog({ entity, entityId, enabled }: UseAuditLogOptions) {
  const query = useInfiniteQuery({
    queryKey: qk.auditLog.list({ entity, entityId }),
    queryFn: ({ pageParam, signal }) =>
      fetchAuditLog(
        {
          entity,
          ...(entityId ? { entityId } : {}),
          page: pageParam,
          pageSize: AUDIT_LOG_PAGE_SIZE,
        },
        { signal },
      ),
    initialPageParam: 1,
    getNextPageParam: (last) => {
      const page = last.page ?? 1;
      const pageSize = last.pageSize ?? AUDIT_LOG_PAGE_SIZE;
      return page * pageSize < (last.total ?? 0) ? page + 1 : undefined;
    },
    enabled,
  });

  const entries = useMemo<AuditLogResponse[]>(
    () => query.data?.pages.flatMap((page) => page.items ?? []) ?? [],
    [query.data],
  );

  return {
    entries,
    data: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: query.fetchNextPage,
  };
}
