import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  addAvailabilityTemplate,
  fetchAvailabilityTemplates,
  generateSlotsFromTemplates,
  removeAvailabilityTemplate,
} from '@/services/availability-templates';

export function useAvailabilityTemplates(enabled = true) {
  return useQuery({
    queryKey: ['availability-templates'],
    queryFn: fetchAvailabilityTemplates,
    enabled,
  });
}

export function useAddAvailabilityTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addAvailabilityTemplate,
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['availability-templates'] }),
  });
}

export function useRemoveAvailabilityTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeAvailabilityTemplate,
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['availability-templates'] }),
  });
}

export function useGenerateSlotsFromTemplates() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: generateSlotsFromTemplates,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['lessons'] });
      void queryClient.invalidateQueries({ queryKey: ['pending-requests'] });
    },
  });
}
