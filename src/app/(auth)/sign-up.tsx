import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { showAlert } from '@/lib/alert';
import { signUpSchema, type SignUpFormValues } from '@/features/auth/schemas';
import { signUp } from '@/services/auth';

const roles = [
  { value: 'coach', label: 'Coach' },
  { value: 'student', label: 'Student' },
] as const;

export default function SignUpScreen() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { control, handleSubmit } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: '', email: '', password: '', role: 'coach' },
  });

  const onSubmit = async (values: SignUpFormValues) => {
    setIsSubmitting(true);
    try {
      await signUp(values);
      showAlert('Check your inbox', 'We sent you a confirmation email. Confirm it, then log in.');
    } catch (error) {
      showAlert('Sign up failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Screen>
      <View className="pt-24">
        <Text className="mb-2 text-4xl font-bold text-ink">Create account</Text>
        <Text className="mb-10 text-base text-ink-secondary">
          Join CoachFlow as a coach or a student.
        </Text>

        <Controller
          control={control}
          name="role"
          render={({ field: { onChange, value } }) => (
            <View className="mb-6 flex-row gap-3">
              {roles.map((role) => (
                <Pressable
                  key={role.value}
                  onPress={() => onChange(role.value)}
                  className={`h-12 flex-1 items-center justify-center rounded-button ${
                    value === role.value ? 'bg-primary' : 'bg-surface'
                  }`}
                >
                  <Text
                    className={`font-semibold ${
                      value === role.value ? 'text-white' : 'text-ink-secondary'
                    }`}
                  >
                    {role.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        />
        <Controller
          control={control}
          name="fullName"
          render={({ field: { onChange, value }, fieldState }) => (
            <TextField
              label="Full name"
              value={value}
              onChangeText={onChange}
              error={fieldState.error?.message}
              placeholder="Jane Doe"
            />
          )}
        />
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
              placeholder="At least 6 characters"
            />
          )}
        />

        <View className="mt-4">
          <Button title="Sign up" onPress={handleSubmit(onSubmit)} loading={isSubmitting} />
        </View>

        <View className="mt-6 flex-row justify-center">
          <Text className="text-ink-secondary">Already have an account? </Text>
          <Link href="/login" className="font-semibold text-primary">
            Log in
          </Link>
        </View>
      </View>
    </Screen>
  );
}
