import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  addNotificationPreference,
  fetchNotificationPreferences,
  removeNotificationPreference,
} from '@/services/notification-preferences';

export function useNotificationPreferences(enabled = true) {
  return useQuery({
    queryKey: ['notification-preferences'],
    queryFn: fetchNotificationPreferences,
    enabled,
  });
}

export function useAddNotificationPreference() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addNotificationPreference,
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['notification-preferences'] }),
  });
}

export function useRemoveNotificationPreference() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeNotificationPreference,
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['notification-preferences'] }),
  });
}
