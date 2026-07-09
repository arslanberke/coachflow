import type { ReactNode } from 'react';
import { View } from 'react-native';

interface CardProps {
  children: ReactNode;
  className?: string;
}

/** Simple rounded card used as the main content container across the app. */
export function Card({ children, className = '' }: CardProps) {
  return (
    <View className={`rounded-card bg-surface p-5 shadow-sm ${className}`}>{children}</View>
  );
}
