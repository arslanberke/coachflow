import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { RescheduleForm } from '@/features/lessons/components/reschedule-form';
import {
  useCancelLesson,
  useDeleteSlot,
  useRequestLesson,
  useRespondReschedule,
} from '@/features/lessons/hooks/use-lessons';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { confirmAsync, showAlert } from '@/lib/alert';
import { formatDateTime, formatTime } from '@/lib/dates';
import type { Lesson, LessonStatus } from '@/types';

const statusLabels: Record<LessonStatus, string> = {
  available: 'Available',
  requested: 'Requested',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const statusStyles: Record<LessonStatus, string> = {
  available: 'bg-primary-light text-primary',
  requested: 'bg-warning-light text-warning',
  confirmed: 'bg-success-light text-success',
  completed: 'bg-surface text-ink-secondary',
  cancelled: 'bg-surface text-ink-secondary',
};

interface LessonCardProps {
  lesson: Lesson;
  isCoach: boolean;
}

/** One slot on the calendar with the actions the current user may take. */
export function LessonCard({ lesson, isCoach }: LessonCardProps) {
  const { data: profile } = useProfile();
  const requestLesson = useRequestLesson();
  const cancelLesson = useCancelLesson();
  const deleteSlot = useDeleteSlot();
  const respondReschedule = useRespondReschedule();
  const [showReschedule, setShowReschedule] = useState(false);

  const hasProposal = lesson.status === 'confirmed' && Boolean(lesson.proposedStartsAt);
  const proposedByMe = hasProposal && lesson.rescheduleBy === profile?.id;
  // Students may only act on lessons they booked; the roster view also
  // shows classmates' confirmed lessons, which they must not touch.
  const canAct = isCoach || Boolean(lesson.studentName);

  const handleRespond = (accept: boolean) => {
    respondReschedule.mutate(
      { lessonId: lesson.id, accept },
      { onError: (error) => showAlert('Could not respond', error.message) },
    );
  };

  const handleRequest = () => {
    requestLesson.mutate(lesson.id, {
      onSuccess: () => showAlert('Request sent', 'Your coach will confirm or decline it.'),
      onError: (error) => showAlert('Could not request', error.message),
    });
  };

  const handleCancel = async () => {
    const ok = await confirmAsync(
      'Cancel lesson',
      'The slot will reopen and other students will be notified.',
    );
    if (!ok) return;
    cancelLesson.mutate(lesson.id, {
      onError: (error) => showAlert('Could not cancel', error.message),
    });
  };

  const handleDelete = async () => {
    const ok = await confirmAsync('Remove slot', 'Delete this open slot from your calendar?');
    if (!ok) return;
    deleteSlot.mutate(lesson.id, {
      onError: (error) => showAlert('Could not remove', error.message),
    });
  };

  return (
    <Card className="mb-2">
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-lg font-semibold text-ink">
            {formatTime(lesson.startsAt)} – {formatTime(lesson.endsAt)}
          </Text>
          {lesson.studentName && isCoach && (
            <Text className="text-base text-ink-secondary">{lesson.studentName}</Text>
          )}
          {lesson.location && (
            <Text className="text-sm text-ink-secondary">{lesson.location}</Text>
          )}
        </View>
        <View className={`rounded-full px-3 py-1 ${statusStyles[lesson.status].split(' ')[0]}`}>
          <Text className={`text-sm font-semibold ${statusStyles[lesson.status].split(' ')[1]}`}>
            {statusLabels[lesson.status]}
          </Text>
        </View>
      </View>

      {hasProposal && lesson.proposedStartsAt && (
        <View className="mt-3 rounded-card bg-warning-light p-3">
          <Text className="text-sm font-semibold text-warning">
            New time proposed: {formatDateTime(lesson.proposedStartsAt)}
          </Text>
          {proposedByMe ? (
            <Text className="mt-1 text-sm text-ink-secondary">
              Waiting for the other person to accept or decline.
            </Text>
          ) : canAct ? (
            <View className="mt-2 flex-row gap-2">
              <View className="flex-1">
                <Button
                  title="Accept"
                  onPress={() => handleRespond(true)}
                  loading={respondReschedule.isPending}
                />
              </View>
              <View className="flex-1">
                <Button
                  title="Decline"
                  variant="secondary"
                  onPress={() => handleRespond(false)}
                  loading={respondReschedule.isPending}
                />
              </View>
            </View>
          ) : null}
        </View>
      )}

      {showReschedule && <RescheduleForm lesson={lesson} onDone={() => setShowReschedule(false)} />}

      <View className="mt-3 flex-row gap-2">
        {!isCoach && lesson.status === 'available' && (
          <View className="flex-1">
            <Button title="Request this slot" onPress={handleRequest} loading={requestLesson.isPending} />
          </View>
        )}
        {isCoach && lesson.status === 'available' && (
          <View className="flex-1">
            <Button title="Remove slot" variant="secondary" onPress={handleDelete} loading={deleteSlot.isPending} />
          </View>
        )}
        {lesson.status === 'confirmed' && !hasProposal && !showReschedule && canAct && (
          <View className="flex-1">
            <Button
              title="Propose new time"
              variant="secondary"
              onPress={() => setShowReschedule(true)}
            />
          </View>
        )}
        {((lesson.status === 'confirmed' && canAct) || (isCoach && lesson.status === 'requested')) && (
          <View className="flex-1">
            <Button title="Cancel lesson" variant="danger" onPress={handleCancel} loading={cancelLesson.isPending} />
          </View>
        )}
      </View>
    </Card>
  );
}
