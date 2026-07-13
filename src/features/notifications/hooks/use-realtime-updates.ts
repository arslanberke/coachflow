import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { supabase } from '@/services/supabase';
import { useAuthStore } from '@/store/auth-store';

interface NotificationRow {
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
}

/**
 * Subscribes to Supabase Realtime while the user is signed in, so the app
 * updates instantly without pull-to-refresh:
 * - a new row in `notifications` for this user refreshes the notification feed
 *   and fires a local push notification (banner + sound)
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
        (payload) => {
          void queryClient.invalidateQueries({ queryKey: ['notifications'] });
          if (payload.eventType === 'INSERT') {
            const row = payload.new as unknown as NotificationRow;
            if (row?.type === 'student_linked') {
              void queryClient.invalidateQueries({ queryKey: ['students'] });
            }
            if (row?.title && Platform.OS !== 'web') {
              void Notifications.scheduleNotificationAsync({
                content: {
                  title: row.title,
                  body: row.body,
                  data: row.data,
                },
                trigger: null,
              });
            }
          }
        },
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
