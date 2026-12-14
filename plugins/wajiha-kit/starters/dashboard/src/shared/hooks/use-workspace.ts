import { useQuery } from '@tanstack/react-query';
import { qk } from '@/shared/constants/query-keys';
import { fetchWorkspace } from '@/shared/services/workspace.service';

export function useWorkspace() {
  return useQuery({
    queryKey: qk.workspace,
    queryFn: ({ signal }) => fetchWorkspace({ signal }),
  });
}
