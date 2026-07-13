import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { ProgressLog } from '@/features/lessons/components/progress-log';
import { FocusBreakdown } from '@/features/lessons/components/student-progress-card';
import { useStudentHistory, useUpdateLessonNotes } from '@/features/lessons/hooks/use-lessons';
import { useCreatePackage, useSetPackagePaid, useStudentPackages } from '@/features/packages/hooks/use-packages';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { useStudents } from '@/features/students/hooks/use-students';
import { showAlert } from '@/lib/alert';
import { formatDateTime } from '@/lib/dates';
import { useI18n, type Translate } from '@/lib/i18n';
import type { Lesson } from '@/types';

function makePackageSchema(t: Translate) {
  return z.object({
    totalLessons: z
      .string()
      .refine((v) => Number.isInteger(Number(v)) && Number(v) >= 1, t('studentDetail.atLeastOneLesson')),
    price: z
      .string()
      .optional()
      .refine((v) => !v || !Number.isNaN(Number(v)), t('studentDetail.enterNumber')),
  });
}

type PackageFormValues = z.infer<ReturnType<typeof makePackageSchema>>;

/**
 * Coach's view of one roster student: remaining package credits,
 * selling a new package, and the lesson history.
 */
export default function StudentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const { data: profile } = useProfile();
  const { data: students } = useStudents(profile?.id, profile?.role === 'coach');
  const student = (students ?? []).find((s) => s.id === id);

  const [showForm, setShowForm] = useState(false);
  const { data: packages } = useStudentPackages(id);
  const createPackage = useCreatePackage();
  const setPaid = useSetPackagePaid();

  const packageSchema = useMemo(() => makePackageSchema(t), [t]);
  const { control, handleSubmit, reset } = useForm<PackageFormValues>({
    resolver: zodResolver(packageSchema),
    defaultValues: { totalLessons: '10', price: '' },
  });

  const onSubmit = (values: PackageFormValues) => {
    if (!profile || !id) return;
    createPackage.mutate(
      {
        coachId: profile.id,
        studentId: id,
        totalLessons: Number(values.totalLessons),
        priceCents: values.price ? Math.round(Number(values.price) * 100) : undefined,
      },
      {
        onSuccess: () => {
          reset();
          setShowForm(false);
        },
        onError: (error) => showAlert(t('studentDetail.couldNotAddPackage'), error.message),
      },
    );
  };

  return (
    <Screen>
      <View className="pt-4">
        <Text className="mb-4 text-3xl font-bold text-ink">
          {student?.displayName ?? t('studentDetail.student')}
        </Text>

        <Text className="mb-2 text-lg font-semibold text-ink">{t('studentDetail.packages')}</Text>
        {(packages ?? []).map((pkg) => (
          <Card key={pkg.id} className="mb-2">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-semibold text-ink">
                {t('students.lessonsLeft', {
                  left: pkg.totalLessons - pkg.usedLessons,
                  total: pkg.totalLessons,
                })}
              </Text>
              {pkg.priceCents != null && (
                <Text className="text-sm text-ink-secondary">
                  {(pkg.priceCents / 100).toLocaleString()} {pkg.currency}
                </Text>
              )}
            </View>
            <View className="mt-2 flex-row items-center justify-between">
              <View
                className={`rounded-full px-3 py-1 ${pkg.isPaid ? 'bg-success-light' : 'bg-warning-light'}`}
              >
                <Text
                  className={`text-sm font-semibold ${pkg.isPaid ? 'text-success' : 'text-warning'}`}
                >
                  {pkg.isPaid ? t('students.paid') : t('students.paymentPending')}
                </Text>
              </View>
              <Button
                title={pkg.isPaid ? t('studentDetail.markUnpaid') : t('studentDetail.markPaid')}
                variant="secondary"
                onPress={() => setPaid.mutate({ packageId: pkg.id, isPaid: !pkg.isPaid })}
                loading={setPaid.isPending}
              />
            </View>
          </Card>
        ))}
        {(packages ?? []).length === 0 && !showForm && (
          <Card className="mb-2">
            <Text className="text-base leading-6 text-ink-secondary">
              {t('studentDetail.noPackagesSell')}
            </Text>
          </Card>
        )}

        <View className="mb-6 mt-2">
          {showForm ? (
            <Card>
              <Text className="mb-4 text-lg font-semibold text-ink">
                {t('studentDetail.newPackage')}
              </Text>
              <Controller
                control={control}
                name="totalLessons"
                render={({ field: { onChange, value }, fieldState }) => (
                  <TextField
                    label={t('studentDetail.numberOfLessons')}
                    value={value ?? ''}
                    onChangeText={onChange}
                    error={fieldState.error?.message}
                    placeholder="10"
                    keyboardType="number-pad"
                  />
                )}
              />
              <Controller
                control={control}
                name="price"
                render={({ field: { onChange, value }, fieldState }) => (
                  <TextField
                    label={t('studentDetail.totalPrice')}
                    value={value ?? ''}
                    onChangeText={onChange}
                    error={fieldState.error?.message}
                    placeholder="5000"
                    keyboardType="decimal-pad"
                  />
                )}
              />
              <View className="mt-2 gap-2">
                <Button
                  title={t('studentDetail.addPackage')}
                  onPress={handleSubmit(onSubmit)}
                  loading={createPackage.isPending}
                />
                <Button title={t('common.cancel')} variant="secondary" onPress={() => setShowForm(false)} />
              </View>
            </Card>
          ) : (
            <Button title={t('studentDetail.addPackage')} onPress={() => setShowForm(true)} />
          )}
        </View>

        <LessonHistory studentId={id} />
        <StudentProgress studentId={id} />
      </View>
    </Screen>
  );
}

function StudentProgress({ studentId }: { studentId: string | undefined }) {
  const { data: history } = useStudentHistory(studentId);
  return (
    <View>
      <FocusBreakdown lessons={history ?? []} />
      <ProgressLog lessons={history ?? []} />
    </View>
  );
}

function LessonHistory({ studentId }: { studentId: string | undefined }) {
  const { t } = useI18n();
  const { data: history } = useStudentHistory(studentId);
  return (
    <View>
      <Text className="mb-2 text-lg font-semibold text-ink">
        {t('studentDetail.lessonHistory')}
      </Text>
      {(history ?? []).map((lesson) => (
        <HistoryCard key={lesson.id} lesson={lesson} />
      ))}
      {(history ?? []).length === 0 && (
        <Card>
          <Text className="text-base leading-6 text-ink-secondary">
            {t('students.noCompleted')}
          </Text>
        </Card>
      )}
    </View>
  );
}

/** One completed lesson with the coach's note, editable in place. */
function HistoryCard({ lesson }: { lesson: Lesson }) {
  const { t } = useI18n();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(lesson.notes ?? '');
  const [focusDraft, setFocusDraft] = useState(lesson.focus ?? '');
  const updateNotes = useUpdateLessonNotes();

  const handleSave = () => {
    updateNotes.mutate(
      { lessonId: lesson.id, notes: draft, focus: focusDraft },
      {
        onSuccess: () => setIsEditing(false),
        onError: (error) => showAlert(t('studentDetail.couldNotSaveNote'), error.message),
      },
    );
  };

  return (
    <Card className="mb-2">
      <Text className="text-base font-semibold text-ink">{formatDateTime(lesson.startsAt)}</Text>
      {lesson.location && <Text className="text-sm text-ink-secondary">{lesson.location}</Text>}

      {isEditing ? (
        <View className="mt-3">
          <TextField
            label={t('studentDetail.lessonNote')}
            value={draft}
            onChangeText={setDraft}
            placeholder={t('studentDetail.notePlaceholder')}
            multiline
          />
          <TextField
            label={t('studentDetail.lessonFocus')}
            value={focusDraft}
            onChangeText={setFocusDraft}
            placeholder={t('studentDetail.focusPlaceholder')}
            autoCapitalize="none"
          />
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Button title={t('studentDetail.saveNote')} onPress={handleSave} loading={updateNotes.isPending} />
            </View>
            <View className="flex-1">
              <Button title={t('common.cancel')} variant="secondary" onPress={() => setIsEditing(false)} />
            </View>
          </View>
        </View>
      ) : (
        <View className="mt-2">
          {lesson.notes && (
            <Text className="mb-2 text-sm leading-5 text-ink-secondary">{lesson.notes}</Text>
          )}
          {lesson.focus && (
            <View className="mb-2 flex-row flex-wrap gap-1">
              {lesson.focus.split(',').map((tag) => (
                <View key={tag} className="rounded-full bg-primary-light px-2 py-0.5">
                  <Text className="text-xs font-semibold text-primary">{tag.trim()}</Text>
                </View>
              ))}
            </View>
          )}
          <Button
            title={lesson.notes ? t('studentDetail.editNote') : t('studentDetail.addNote')}
            variant="secondary"
            onPress={() => {
              setDraft(lesson.notes ?? '');
              setFocusDraft(lesson.focus ?? '');
              setIsEditing(true);
            }}
          />
        </View>
      )}
    </Card>
  );
}
