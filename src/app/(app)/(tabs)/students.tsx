import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Platform, Pressable, Share, Text, View } from 'react-native';
import { z } from 'zod';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { EmptyCard } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { ProgressLog } from '@/features/lessons/components/progress-log';
import { useMyHistory } from '@/features/lessons/hooks/use-lessons';
import { useMyPackages } from '@/features/packages/hooks/use-packages';
import { useProfile } from '@/features/profile/hooks/use-profile';
import {
    useAddStudent,
    useClaimInvite,
    useMyCoaches,
    useRemoveStudent,
    useSetStudentArchived,
    useStudents,
} from '@/features/students/hooks/use-students';
import { confirmAsync, showAlert } from '@/lib/alert';
import { formatDateTime } from '@/lib/dates';
import { useI18n, type Translate } from '@/lib/i18n';

function makeStudentSchema(t: Translate) {
  return z.object({
    displayName: z.string().min(2, t('students.nameMin')),
    inviteEmail: z
      .string()
      .email(t('auth.emailInvalid'))
      .optional()
      .or(z.literal('')),
    phone: z.string().optional(),
  });
}

type StudentFormValues = z.infer<ReturnType<typeof makeStudentSchema>>;

/**
 * Coach: manage the roster (add by email so students link automatically).
 * Student: see which coaches they belong to.
 */
export default function StudentsScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const isCoach = profile?.role === 'coach';

  const [showForm, setShowForm] = useState(false);
  const { data: students } = useStudents(profile?.id, isCoach);
  const { data: coaches } = useMyCoaches(Boolean(profile) && !isCoach);
  const addStudent = useAddStudent();
  const removeStudent = useRemoveStudent();
  const setArchived = useSetStudentArchived();

  const activeStudents = (students ?? []).filter((s) => !s.archivedAt);
  const archivedStudents = (students ?? []).filter((s) => s.archivedAt);

  const studentSchema = useMemo(() => makeStudentSchema(t), [t]);
  const { control, handleSubmit, reset } = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: { displayName: '', inviteEmail: '', phone: '' },
  });

  const onSubmit = (values: StudentFormValues) => {
    if (!profile) return;
    addStudent.mutate(
      {
        coachId: profile.id,
        displayName: values.displayName,
        inviteEmail: values.inviteEmail || undefined,
        phone: values.phone || undefined,
      },
      {
        onSuccess: () => {
          reset();
          setShowForm(false);
        },
        onError: (error) => showAlert(t('students.couldNotAdd'), error.message),
      },
    );
  };

  const handleArchive = async (studentId: string, name: string) => {
    const ok = await confirmAsync(
      t('students.archiveConfirmTitle'),
      t('students.archiveConfirmBody', { name }),
    );
    if (!ok) return;
    setArchived.mutate(
      { studentId, archived: true },
      { onError: (error) => showAlert(t('students.couldNotArchive'), error.message) },
    );
  };

  const handleUnarchive = (studentId: string) => {
    setArchived.mutate(
      { studentId, archived: false },
      { onError: (error) => showAlert(t('students.couldNotArchive'), error.message) },
    );
  };

  const handleRemove = async (studentId: string, name: string) => {
    const ok = await confirmAsync(
      t('students.removeConfirmTitle'),
      t('students.removeConfirmBody', { name }),
    );
    if (!ok) return;
    removeStudent.mutate(studentId, {
      onError: (error) => showAlert(t('students.couldNotRemove'), error.message),
    });
  };

  if (!isCoach) {
    return (
      <Screen
        onRefresh={() => void queryClient.refetchQueries({ queryKey: ['my-coaches'] })}
        refreshing={queryClient.isFetching({ queryKey: ['my-coaches'] }) > 0}
      >
        <View className="pt-4">
          <Text className="mb-4 text-3xl font-bold text-ink">{t('students.myCoaches')}</Text>
          <ClaimInviteCard />
          {(coaches ?? []).map((coach) => (
            <Card key={coach.coachId} className="mb-2">
              <View className="flex-row items-center gap-3">
                <Avatar name={coach.coachName} />
                <Text className="text-lg font-semibold text-ink">{coach.coachName}</Text>
              </View>
            </Card>
          ))}
          {(coaches ?? []).length === 0 && (
            <EmptyCard iconName="people-outline" message={t('students.noCoach')} />
          )}

          <StudentPackagesAndHistory enabled={Boolean(profile)} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      onRefresh={() => void queryClient.refetchQueries({ queryKey: ['students'] })}
      refreshing={queryClient.isFetching({ queryKey: ['students'] }) > 0}
    >
      <View className="pt-4">
        <Text className="mb-4 text-3xl font-bold text-ink">{t('tabs.students')}</Text>

        <View className="mb-4">
          {showForm ? (
            <Card>
              <Text className="mb-4 text-lg font-semibold text-ink">
                {t('students.newStudent')}
              </Text>
              <Controller
                control={control}
                name="displayName"
                render={({ field: { onChange, value }, fieldState }) => (
                  <TextField
                    label={t('students.name')}
                    value={value}
                    onChangeText={onChange}
                    error={fieldState.error?.message}
                    placeholder="Jane Doe"
                  />
                )}
              />
              <Controller
                control={control}
                name="inviteEmail"
                render={({ field: { onChange, value }, fieldState }) => (
                  <TextField
                    label={t('students.emailLinks')}
                    value={value ?? ''}
                    onChangeText={onChange}
                    error={fieldState.error?.message}
                    placeholder="student@example.com"
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                )}
              />
              <Controller
                control={control}
                name="phone"
                render={({ field: { onChange, value }, fieldState }) => (
                  <TextField
                    label={t('students.phoneOptional')}
                    value={value ?? ''}
                    onChangeText={onChange}
                    error={fieldState.error?.message}
                    placeholder="+90 ..."
                    keyboardType="phone-pad"
                  />
                )}
              />
              <View className="mt-2 gap-2">
                <Button
                  title={t('students.addStudent')}
                  onPress={handleSubmit(onSubmit)}
                  loading={addStudent.isPending}
                />
                <Button title={t('common.cancel')} variant="secondary" onPress={() => setShowForm(false)} />
              </View>
            </Card>
          ) : (
            <Button title={t('students.addStudent')} onPress={() => setShowForm(true)} />
          )}
        </View>

        {activeStudents.map((student) => (
          <Pressable key={student.id} onPress={() => router.push(`/student/${student.id}`)}>
            <Card className="mb-2">
              <View className="flex-row items-center justify-between">
                <Avatar name={student.displayName} />
                <View className="ml-3 flex-1">
                  <Text className="text-lg font-semibold text-ink">{student.displayName}</Text>
                  <Text className="text-sm text-ink-secondary">
                    {student.profileId
                      ? t('students.linked')
                      : student.inviteEmail
                        ? t('students.invited', { email: student.inviteEmail })
                        : t('students.notUsingApp')}
                  </Text>
                  {!student.profileId && (
                    <Pressable
                      onPress={() => void shareInviteCode(student.inviteCode, t)}
                      className="mt-1 flex-row items-center gap-1"
                    >
                      <Text className="text-xs font-semibold text-primary">
                        {t('students.inviteCode', { code: student.inviteCode })} · {t('students.shareCode')}
                      </Text>
                    </Pressable>
                  )}
                  <Text className="mt-1 text-xs text-primary">
                    {t('students.tapForPackages')}
                  </Text>
                </View>
                <Button
                  title={t('students.archive')}
                  variant="secondary"
                  onPress={() => handleArchive(student.id, student.displayName)}
                />
              </View>
            </Card>
          </Pressable>
        ))}

        {archivedStudents.length > 0 && (
          <View className="mt-4">
            <Text className="mb-2 text-lg font-semibold text-ink">
              {t('students.archivedStudents')}
            </Text>
            {archivedStudents.map((student) => (
              <Pressable key={student.id} onPress={() => router.push(`/student/${student.id}`)}>
                <Card className="mb-2">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1">
                      <Text className="text-lg font-semibold text-ink-secondary">
                        {student.displayName}
                      </Text>
                      <Text className="text-sm text-ink-tertiary">
                        {t('students.archivedLabel')}
                      </Text>
                    </View>
                    <View className="flex-row gap-2">
                      <Button
                        title={t('students.unarchive')}
                        variant="secondary"
                        onPress={() => handleUnarchive(student.id)}
                      />
                      <Button
                        title={t('common.remove')}
                        variant="danger"
                        onPress={() => handleRemove(student.id, student.displayName)}
                      />
                    </View>
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        )}

        {(students ?? []).length === 0 && !showForm && (
          <EmptyCard iconName="people-outline" message={t('students.noStudents')} />
        )}
      </View>
    </Screen>
  );
}

/** Shares the invite code (native share sheet; clipboard on web). */
async function shareInviteCode(code: string, t: Translate) {
  const message = t('students.inviteShareMessage', { code });
  if (Platform.OS === 'web') {
    try {
      await navigator.clipboard.writeText(message);
      showAlert(t('students.codeCopied'), message);
    } catch {
      showAlert(t('students.inviteCode', { code }), message);
    }
    return;
  }
  try {
    await Share.share({ message });
  } catch {
    // User dismissed the share sheet — nothing to do.
  }
}

/** Student enters a coach's invite code to join their roster instantly. */
function ClaimInviteCard() {
  const { t } = useI18n();
  const [code, setCode] = useState('');
  const claimInvite = useClaimInvite();

  const handleClaim = () => {
    const trimmed = code.trim();
    if (!trimmed) return;
    claimInvite.mutate(trimmed, {
      onSuccess: () => {
        setCode('');
        showAlert(t('students.linkedSuccess'), t('students.linkedSuccessBody'));
      },
      onError: (error) => showAlert(t('students.couldNotLink'), error.message),
    });
  };

  return (
    <Card className="mb-4">
      <Text className="mb-1 text-lg font-semibold text-ink">{t('students.linkCoachTitle')}</Text>
      <Text className="mb-3 text-sm leading-5 text-ink-secondary">
        {t('students.linkCoachBody')}
      </Text>
      <TextField
        label={t('students.inviteCodeLabel')}
        value={code}
        onChangeText={setCode}
        placeholder="3F9A2C"
        autoCapitalize="characters"
      />
      <Button
        title={t('students.linkCoach')}
        onPress={handleClaim}
        loading={claimInvite.isPending}
        disabled={!code.trim()}
      />
    </Card>
  );
}

/** Student view: remaining lesson credits and past lessons across coaches. */
function StudentPackagesAndHistory({ enabled }: { enabled: boolean }) {
  const { t } = useI18n();
  const { data: packages } = useMyPackages(enabled);
  const { data: history } = useMyHistory(enabled);

  return (
    <View className="mt-6">
      <Text className="mb-2 text-lg font-semibold text-ink">{t('students.myPackages')}</Text>
      {(packages ?? []).map((pkg) => (
        <Card key={pkg.id} className="mb-2">
          <View className="flex-row items-center justify-between">
            <Text className="text-base font-semibold text-ink">
              {t('students.lessonsLeft', {
                left: pkg.totalLessons - pkg.usedLessons,
                total: pkg.totalLessons,
              })}
            </Text>
            <View
              className={`rounded-full px-3 py-1 ${pkg.isPaid ? 'bg-success-light' : 'bg-warning-light'}`}
            >
              <Text
                className={`text-sm font-semibold ${pkg.isPaid ? 'text-success' : 'text-warning'}`}
              >
                {pkg.isPaid ? t('students.paid') : t('students.paymentPending')}
              </Text>
            </View>
          </View>
        </Card>
      ))}
      {(packages ?? []).length === 0 && (
        <Card className="mb-2">
          <Text className="text-base leading-6 text-ink-secondary">
            {t('students.noPackages')}
          </Text>
        </Card>
      )}

      <Text className="mb-2 mt-4 text-lg font-semibold text-ink">{t('students.pastLessons')}</Text>
      {(history ?? []).map((lesson) => (
        <Card key={lesson.id} className="mb-2">
          <Text className="text-base font-semibold text-ink">
            {formatDateTime(lesson.startsAt)}
          </Text>
          {lesson.location && <Text className="text-sm text-ink-secondary">{lesson.location}</Text>}
          {lesson.notes && (
            <Text className="mt-1 text-sm leading-5 text-ink-secondary">
              {t('students.coachNote', { note: lesson.notes })}
            </Text>
          )}
        </Card>
      ))}
      {(history ?? []).length === 0 && (
        <Card>
          <Text className="text-base leading-6 text-ink-secondary">{t('students.noCompleted')}</Text>
        </Card>
      )}

      <ProgressLog lessons={history ?? []} />
    </View>
  );
}
