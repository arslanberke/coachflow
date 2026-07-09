import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { showAlert } from '@/lib/alert';
import { loginSchema, type LoginFormValues } from '@/features/auth/schemas';
import { signIn } from '@/services/auth';

export default function LoginScreen() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { control, handleSubmit } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setIsSubmitting(true);
    try {
      // On success the auth listener updates the store and
      // the root layout automatically switches to the app screens.
      await signIn(values.email, values.password);
    } catch (error) {
      showAlert('Login failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Screen>
      <View className="pt-24">
        <Text className="mb-2 text-4xl font-bold text-ink">CoachFlow</Text>
        <Text className="mb-10 text-base text-ink-secondary">
          Manage your lessons, students and schedule.
        </Text>

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, value }, fieldState }) => (
            <TextField
              label="Email"
              value={value}
              onChangeText={onChange}
              error={fieldState.error?.message}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="you@example.com"
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, value }, fieldState }) => (
            <TextField
              label="Password"
              value={value}
              onChangeText={onChange}
              error={fieldState.error?.message}
              secureTextEntry
              placeholder="••••••••"
            />
          )}
        />

        <View className="mt-4">
          <Button title="Log in" onPress={handleSubmit(onSubmit)} loading={isSubmitting} />
        </View>

        <View className="mt-6 flex-row justify-center">
          <Text className="text-ink-secondary">No account yet? </Text>
          <Link href="/sign-up" className="font-semibold text-primary">
            Sign up
          </Link>
        </View>
      </View>
    </Screen>
  );
}
