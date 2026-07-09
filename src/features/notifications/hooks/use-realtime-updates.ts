import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { supabase } from '@/services/supabase';
import { useAuthStore } from '@/store/auth-store';

/**
 * Subscribes to Supabase Realtime while the user is signed in, so the app
 * updates instantly without pull-to-refresh:
 * - a new row in `notifications` for this user refreshes the notification feed
 * - any change in `lessons` refreshes the calendar and pending requests
 * Mount once, inside the signed-in layout.
 */
export function useRealtimeUpdates() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`live-updates-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lessons' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['lessons'] });
        void queryClient.invalidateQueries({ queryKey: ['pending-requests'] });
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);
}
