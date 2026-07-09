import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import { useCoachingTypes, useUpdateProfile } from '@/features/profile/hooks/use-profile';
import { showAlert } from '@/lib/alert';
import type { Profile } from '@/types';

const profileSchema = z.object({
  fullName: z.string().min(2, 'Enter your name'),
  phone: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

/** Edit the signed-in user's name, phone and (for coaches) discipline. */
export function EditProfileForm({ profile }: { profile: Profile }) {
  const isCoach = profile.role === 'coach';
  const { data: coachingTypes } = useCoachingTypes(isCoach);
  const updateProfile = useUpdateProfile();
  const [coachingTypeId, setCoachingTypeId] = useState(profile.coachingTypeId);

  const { control, handleSubmit } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: profile.fullName, phone: profile.phone ?? '' },
  });

  const onSubmit = (values: ProfileFormValues) => {
    updateProfile.mutate(
      {
        userId: profile.id,
        fullName: values.fullName,
        phone: values.phone,
        coachingTypeId,
      },
      {
        onSuccess: () => showAlert('Profile saved', 'Your changes are live.'),
        onError: (error) => showAlert('Could not save', error.message),
      },
    );
  };

  return (
    <Card>
      <Text className="mb-4 text-lg font-semibold text-ink">Edit profile</Text>
      <Controller
        control={control}
        name="fullName"
        render={({ field: { onChange, value }, fieldState }) => (
          <TextField
            label="Name"
            value={value}
            onChangeText={onChange}
            error={fieldState.error?.message}
            placeholder="Your name"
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

      {isCoach && (
        <View className="mb-4">
          <Text className="mb-2 text-sm font-medium text-ink-secondary">What do you coach?</Text>
          <View className="flex-row flex-wrap gap-2">
            {(coachingTypes ?? []).map((type) => {
              const selected = type.id === coachingTypeId;
              return (
                <Pressable
                  key={type.id}
                  onPress={() => setCoachingTypeId(selected ? null : type.id)}
                  className={`rounded-full px-4 py-2 ${selected ? 'bg-primary' : 'bg-background'}`}
                >
                  <Text
                    className={`text-sm font-semibold ${selected ? 'text-white' : 'text-ink-secondary'}`}
                  >
                    {type.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <Button title="Save profile" onPress={handleSubmit(onSubmit)} loading={updateProfile.isPending} />
    </Card>
  );
}
