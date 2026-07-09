import { ActivityIndicator, Pressable, Text } from 'react-native';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
}

const containerStyles: Record<ButtonVariant, string> = {
  primary: 'bg-primary',
  secondary: 'bg-primary-light',
  danger: 'bg-danger',
};

const labelStyles: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-primary',
  danger: 'text-white',
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`h-14 items-center justify-center rounded-button active:opacity-80 ${containerStyles[variant]} ${isDisabled ? 'opacity-50' : ''}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? '#0A84FF' : '#FFFFFF'} />
      ) : (
        <Text className={`text-base font-semibold ${labelStyles[variant]}`}>{title}</Text>
      )}
    </Pressable>
  );
}
