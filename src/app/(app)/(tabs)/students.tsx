import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useMyHistory } from '@/features/lessons/hooks/use-lessons';
import { useMyPackages } from '@/features/packages/hooks/use-packages';
import { useProfile } from '@/features/profile/hooks/use-profile';
import {
  useAddStudent,
  useMyCoaches,
  useRemoveStudent,
  useStudents,
} from '@/features/students/hooks/use-students';
import { confirmAsync, showAlert } from '@/lib/alert';
import { formatDateTime } from '@/lib/dates';

const studentSchema = z.object({
  displayName: z.string().min(2, 'Enter the student’s name'),
  inviteEmail: z
    .string()
    .email('Enter a valid email address')
    .optional()
    .or(z.literal('')),
  phone: z.string().optional(),
});

type StudentFormValues = z.infer<typeof studentSchema>;

/**
 * Coach: manage the roster (add by email so students link automatically).
 * Student: see which coaches they belong to.
 */
export default function StudentsScreen() {
  const router = useRouter();
  const { data: profile } = useProfile();
  const isCoach = profile?.role === 'coach';

  const [showForm, setShowForm] = useState(false);
  const { data: students } = useStudents(profile?.id, isCoach);
  const { data: coaches } = useMyCoaches(Boolean(profile) && !isCoach);
  const addStudent = useAddStudent();
  const removeStudent = useRemoveStudent();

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
        onError: (error) => showAlert('Could not add student', error.message),
      },
    );
  };

  const handleRemove = async (studentId: string, name: string) => {
    const ok = await confirmAsync('Remove student', `Remove ${name} from your list?`);
    if (!ok) return;
    removeStudent.mutate(studentId, {
      onError: (error) => showAlert('Could not remove', error.message),
    });
  };

  if (!isCoach) {
    return (
      <Screen>
        <View className="pt-4">
          <Text className="mb-4 text-3xl font-bold text-ink">My coaches</Text>
          {(coaches ?? []).map((coach) => (
            <Card key={coach.coachId} className="mb-2">
              <Text className="text-lg font-semibold text-ink">{coach.coachName}</Text>
            </Card>
          ))}
          {(coaches ?? []).length === 0 && (
            <Card>
              <Text className="text-base leading-6 text-ink-secondary">
                No coach yet. Ask your coach to add you with the email you signed up with.
              </Text>
            </Card>
          )}

          <StudentPackagesAndHistory enabled={Boolean(profile)} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View className="pt-4">
        <Text className="mb-4 text-3xl font-bold text-ink">Students</Text>

        <View className="mb-4">
          {showForm ? (
            <Card>
              <Text className="mb-4 text-lg font-semibold text-ink">New student</Text>
              <Controller
                control={control}
                name="displayName"
                render={({ field: { onChange, value }, fieldState }) => (
                  <TextField
                    label="Name"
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
                    label="Email (links their app account)"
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
                    label="Phone (optional)"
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
                  title="Add student"
                  onPress={handleSubmit(onSubmit)}
                  loading={addStudent.isPending}
                />
                <Button title="Cancel" variant="secondary" onPress={() => setShowForm(false)} />
              </View>
            </Card>
          ) : (
            <Button title="Add student" onPress={() => setShowForm(true)} />
          )}
        </View>

        {(students ?? []).map((student) => (
          <Pressable key={student.id} onPress={() => router.push(`/student/${student.id}`)}>
            <Card className="mb-2">
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-lg font-semibold text-ink">{student.displayName}</Text>
                  <Text className="text-sm text-ink-secondary">
                    {student.profileId
                      ? 'Linked to app account'
                      : student.inviteEmail
                        ? `Invited: ${student.inviteEmail}`
                        : 'Not using the app yet'}
                  </Text>
                  <Text className="mt-1 text-xs text-primary">
                    Tap for packages &amp; history
                  </Text>
                </View>
                <Button
                  title="Remove"
                  variant="secondary"
                  onPress={() => handleRemove(student.id, student.displayName)}
                />
              </View>
            </Card>
          </Pressable>
        ))}

        {(students ?? []).length === 0 && !showForm && (
          <Card>
            <Text className="text-base leading-6 text-ink-secondary">
              No students yet. Add your first student — if you enter the email they use in the
              app, their account links automatically.
            </Text>
          </Card>
        )}
      </View>
    </Screen>
  );
}

/** Student view: remaining lesson credits and past lessons across coaches. */
function StudentPackagesAndHistory({ enabled }: { enabled: boolean }) {
  const { data: packages } = useMyPackages(enabled);
  const { data: history } = useMyHistory(enabled);

  return (
    <View className="mt-6">
      <Text className="mb-2 text-lg font-semibold text-ink">My packages</Text>
      {(packages ?? []).map((pkg) => (
        <Card key={pkg.id} className="mb-2">
          <View className="flex-row items-center justify-between">
            <Text className="text-base font-semibold text-ink">
              {pkg.totalLessons - pkg.usedLessons} of {pkg.totalLessons} lessons left
            </Text>
            <View
              className={`rounded-full px-3 py-1 ${pkg.isPaid ? 'bg-success-light' : 'bg-warning-light'}`}
            >
              <Text
                className={`text-sm font-semibold ${pkg.isPaid ? 'text-success' : 'text-warning'}`}
              >
                {pkg.isPaid ? 'Paid' : 'Payment pending'}
              </Text>
            </View>
          </View>
        </Card>
      ))}
      {(packages ?? []).length === 0 && (
        <Card className="mb-2">
          <Text className="text-base leading-6 text-ink-secondary">
            No packages yet. Your coach can add one for you.
          </Text>
        </Card>
      )}

      <Text className="mb-2 mt-4 text-lg font-semibold text-ink">Past lessons</Text>
      {(history ?? []).map((lesson) => (
        <Card key={lesson.id} className="mb-2">
          <Text className="text-base font-semibold text-ink">
            {formatDateTime(lesson.startsAt)}
          </Text>
          {lesson.location && <Text className="text-sm text-ink-secondary">{lesson.location}</Text>}
          {lesson.notes && (
            <Text className="mt-1 text-sm leading-5 text-ink-secondary">
              Coach’s note: {lesson.notes}
            </Text>
          )}
        </Card>
      ))}
      {(history ?? []).length === 0 && (
        <Card>
          <Text className="text-base leading-6 text-ink-secondary">No completed lessons yet.</Text>
        </Card>
      )}
    </View>
  );
}
