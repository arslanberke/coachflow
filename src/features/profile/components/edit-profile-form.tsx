import { zodResolver } from '@hookform/resolvers/zod';
import * as ImagePicker from 'expo-image-picker';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Image, Pressable, Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import { useCoachingTypes, useUpdateProfile, useUploadAvatar } from '@/features/profile/hooks/use-profile';
import { showAlert } from '@/lib/alert';
import { useI18n, type Translate } from '@/lib/i18n';
import type { Profile } from '@/types';

function makeProfileSchema(t: Translate) {
  return z.object({
    fullName: z.string().min(2, t('profile.nameMin')),
    phone: z.string().optional(),
  });
}

type ProfileFormValues = z.infer<ReturnType<typeof makeProfileSchema>>;

/** Edit the signed-in user's name, phone and (for coaches) discipline. */
export function EditProfileForm({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  const isCoach = profile.role === 'coach';
  const { data: coachingTypes } = useCoachingTypes(isCoach);
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const [coachingTypeId, setCoachingTypeId] = useState(profile.coachingTypeId);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return;
    uploadAvatar.mutate(
      { userId: profile.id, uri: result.assets[0].uri },
      {
        onError: (error) => showAlert(t('profile.photoUploadFailed'), error.message),
      },
    );
  };

  const profileSchema = useMemo(() => makeProfileSchema(t), [t]);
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
        onSuccess: () => showAlert(t('profile.saved'), t('profile.savedBody')),
        onError: (error) => showAlert(t('common.couldNotSave'), error.message),
      },
    );
  };

  return (
    <Card>
      <Text className="mb-4 text-lg font-semibold text-ink">{t('profile.edit')}</Text>

      <View className="mb-4 items-center">
        <Pressable onPress={pickImage} disabled={uploadAvatar.isPending}>
          {profile.avatarUrl ? (
            <Image
              source={{ uri: profile.avatarUrl }}
              className="h-24 w-24 rounded-full"
              resizeMode="cover"
            />
          ) : (
            <View className="h-24 w-24 items-center justify-center rounded-full bg-primary">
              <Text className="text-3xl font-bold text-white">
                {profile.fullName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <Text className="mt-2 text-sm font-semibold text-primary">
            {uploadAvatar.isPending ? t('common.loading') : t('profile.changePhoto')}
          </Text>
        </Pressable>
      </View>
      <Controller
        control={control}
        name="fullName"
        render={({ field: { onChange, value }, fieldState }) => (
          <TextField
            label={t('students.name')}
            value={value}
            onChangeText={onChange}
            error={fieldState.error?.message}
            placeholder={t('profile.yourName')}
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

      {isCoach && (
        <View className="mb-4">
          <Text className="mb-2 text-sm font-medium text-ink-secondary">{t('profile.whatCoach')}</Text>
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

      <Button title={t('profile.save')} onPress={handleSubmit(onSubmit)} loading={updateProfile.isPending} />
    </Card>
  );
}
