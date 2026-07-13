import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useThemeColors } from '@/constants/theme';
import { AssignStudentForm } from '@/features/lessons/components/assign-student-form';
import { RescheduleForm } from '@/features/lessons/components/reschedule-form';
import {
  useCancelLesson,
  useDeleteSlot,
  useRequestLesson,
  useRespondReschedule,
  useWithdrawRequest,
} from '@/features/lessons/hooks/use-lessons';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { confirmAsync, showAlert } from '@/lib/alert';
import { formatDateTime, formatTime } from '@/lib/dates';
import { useI18n, type Translate } from '@/lib/i18n';
import type { Lesson, LessonStatus } from '@/types';

function statusLabel(t: Translate, status: LessonStatus): string {
  return t(`status.${status}`);
}

const statusStyles: Record<LessonStatus, string> = {
  available: 'bg-primary-light text-primary',
  requested: 'bg-warning-light text-warning',
  confirmed: 'bg-success-light text-success',
  completed: 'bg-surface text-ink-secondary',
  cancelled: 'bg-surface text-ink-secondary',
};

const statusIcons: Record<LessonStatus, keyof typeof Ionicons.glyphMap> = {
  available: 'time-outline',
  requested: 'hourglass-outline',
  confirmed: 'checkmark-circle',
  completed: 'checkmark-done',
  cancelled: 'close-circle',
};

interface LessonCardProps {
  lesson: Lesson;
  isCoach: boolean;
}

/** One slot on the calendar with the actions the current user may take. */
export function LessonCard({ lesson, isCoach }: LessonCardProps) {
  const { t } = useI18n();
  const colors = useThemeColors();
  const statusIconColors: Record<LessonStatus, string> = {
    available: colors.primary,
    requested: '#FF9500',
    confirmed: colors.success,
    completed: colors.inkSecondary,
    cancelled: colors.inkSecondary,
  };
  const { data: profile } = useProfile();
  const requestLesson = useRequestLesson();
  const cancelLesson = useCancelLesson();
  const deleteSlot = useDeleteSlot();
  const respondReschedule = useRespondReschedule();
  const withdrawRequest = useWithdrawRequest();
  const [showReschedule, setShowReschedule] = useState(false);
  const [showAssign, setShowAssign] = useState(false);

  const hasProposal = lesson.status === 'confirmed' && Boolean(lesson.proposedStartsAt);
  const proposedByMe = hasProposal && lesson.rescheduleBy === profile?.id;
  // Students may only act on lessons they booked; the roster view also
  // shows classmates' confirmed lessons, which they must not touch.
  const canAct = isCoach || Boolean(lesson.studentName);

  const handleRespond = (accept: boolean) => {
    respondReschedule.mutate(
      { lessonId: lesson.id, accept },
      { onError: (error) => showAlert(t('lesson.couldNotRespond'), error.message) },
    );
  };

  const handleRequest = () => {
    requestLesson.mutate(lesson.id, {
      onSuccess: () => showAlert(t('lesson.requestSent'), t('lesson.requestSentBody')),
      onError: (error) => showAlert(t('lesson.couldNotRequest'), error.message),
    });
  };

  const handleCancel = async () => {
    const ok = await confirmAsync(
      t('lesson.cancelConfirmTitle'),
      t('lesson.cancelConfirmBody'),
    );
    if (!ok) return;
    cancelLesson.mutate(lesson.id, {
      onError: (error) => showAlert(t('lesson.couldNotCancel'), error.message),
    });
  };

  const handleWithdraw = async () => {
    const ok = await confirmAsync(
      t('lesson.withdrawConfirmTitle'),
      t('lesson.withdrawConfirmBody'),
    );
    if (!ok) return;
    withdrawRequest.mutate(lesson.id, {
      onError: (error) => showAlert(t('lesson.couldNotWithdraw'), error.message),
    });
  };

  const handleDelete = async () => {
    const ok = await confirmAsync(t('lesson.removeConfirmTitle'), t('lesson.removeConfirmBody'));
    if (!ok) return;
    deleteSlot.mutate(lesson.id, {
      onError: (error) => showAlert(t('lesson.couldNotRemove'), error.message),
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
            <View className="mt-1 flex-row items-center gap-2">
              <Avatar name={lesson.studentName} size="sm" />
              <Text className="text-base text-ink-secondary">{lesson.studentName}</Text>
            </View>
          )}
          {lesson.location && (
            <Text className="text-sm text-ink-secondary">{lesson.location}</Text>
          )}
        </View>
        <View
          className={`flex-row items-center gap-1 rounded-full px-3 py-1 ${statusStyles[lesson.status].split(' ')[0]}`}
        >
          <Ionicons
            name={statusIcons[lesson.status]}
            size={14}
            color={statusIconColors[lesson.status]}
          />
          <Text className={`text-sm font-semibold ${statusStyles[lesson.status].split(' ')[1]}`}>
            {statusLabel(t, lesson.status)}
          </Text>
        </View>
      </View>

      {hasProposal && lesson.proposedStartsAt && (
        <View className="mt-3 rounded-card bg-warning-light p-3">
          <Text className="text-sm font-semibold text-warning">
            {t('lesson.newTimeProposed', { time: formatDateTime(lesson.proposedStartsAt) })}
          </Text>
          {proposedByMe ? (
            <Text className="mt-1 text-sm text-ink-secondary">
              {t('lesson.waitingOther')}
            </Text>
          ) : canAct ? (
            <View className="mt-2 flex-row gap-2">
              <View className="flex-1">
                <Button
                  title={t('lesson.accept')}
                  onPress={() => handleRespond(true)}
                  loading={respondReschedule.isPending}
                />
              </View>
              <View className="flex-1">
                <Button
                  title={t('lesson.decline')}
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

      {showAssign && <AssignStudentForm lesson={lesson} onDone={() => setShowAssign(false)} />}

      <View className="mt-3 flex-row gap-2">
        {!isCoach && lesson.status === 'available' && (
          <View className="flex-1">
            <Button title={t('lesson.requestSlot')} onPress={handleRequest} loading={requestLesson.isPending} />
          </View>
        )}
        {isCoach && lesson.status === 'available' && !showAssign && (
          <View className="flex-1">
            <Button title={t('lesson.assignStudent')} onPress={() => setShowAssign(true)} />
          </View>
        )}
        {isCoach && lesson.status === 'available' && (
          <View className="flex-1">
            <Button title={t('lesson.removeSlot')} variant="secondary" onPress={handleDelete} loading={deleteSlot.isPending} />
          </View>
        )}
        {!isCoach && lesson.status === 'requested' && Boolean(lesson.studentName) && (
          <View className="flex-1">
            <Button
              title={t('lesson.withdrawRequest')}
              variant="secondary"
              onPress={handleWithdraw}
              loading={withdrawRequest.isPending}
            />
          </View>
        )}
        {lesson.status === 'confirmed' && !hasProposal && !showReschedule && canAct && (
          <View className="flex-1">
            <Button
              title={t('lesson.proposeNewTime')}
              variant="secondary"
              onPress={() => setShowReschedule(true)}
            />
          </View>
        )}
        {((lesson.status === 'confirmed' && canAct) || (isCoach && lesson.status === 'requested')) && (
          <View className="flex-1">
            <Button title={t('lesson.cancelLesson')} variant="danger" onPress={handleCancel} loading={cancelLesson.isPending} />
          </View>
        )}
      </View>
    </Card>
  );
}
