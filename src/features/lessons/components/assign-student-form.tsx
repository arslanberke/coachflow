import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { useBookStudent } from '@/features/lessons/hooks/use-lessons';
import { useStudents } from '@/features/students/hooks/use-students';
import { confirmAsync, showAlert } from '@/lib/alert';
import { useI18n } from '@/lib/i18n';
import type { Lesson } from '@/types';

/** Coach picks a roster student to book directly into an open slot. */
export function AssignStudentForm({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const { t } = useI18n();
  const { data: students } = useStudents(lesson.coachId);
  const bookStudent = useBookStudent();

  const active = (students ?? []).filter((student) => !student.archivedAt);

  const handlePick = async (studentId: string, name: string) => {
    const ok = await confirmAsync(
      t('lesson.assignConfirmTitle'),
      t('lesson.assignConfirmBody', { name }),
    );
    if (!ok) return;
    bookStudent.mutate(
      { lessonId: lesson.id, studentId },
      {
        onSuccess: onDone,
        onError: (error) => showAlert(t('lesson.couldNotAssign'), error.message),
      },
    );
  };

  return (
    <View className="mt-3 rounded-card bg-surface p-3">
      <Text className="mb-2 text-sm font-semibold text-ink">{t('lesson.assignPick')}</Text>
      {active.map((student) => (
        <Pressable
          key={student.id}
          disabled={bookStudent.isPending}
          onPress={() => handlePick(student.id, student.displayName)}
          className="mb-1 rounded-card bg-background px-3 py-2"
        >
          <Text className="text-base text-ink">{student.displayName}</Text>
        </Pressable>
      ))}
      {active.length === 0 && (
        <Text className="mb-2 text-sm text-ink-secondary">{t('lesson.noStudentsToAssign')}</Text>
      )}
      <View className="mt-1">
        <Button title={t('common.cancel')} variant="secondary" onPress={onDone} />
      </View>
    </View>
  );
}
