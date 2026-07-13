import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { addDays, formatWeekdayNarrow, isSameDay } from '@/lib/dates';
import type { Lesson } from '@/types';

interface WeekStripProps {
  weekStart: Date;
  lessons: Lesson[];
  selectedDay: Date | null;
  onSelectDay: (day: Date) => void;
}

/** One row of the week's days: tap a day to open its hour-by-hour detail. */
export function WeekStrip({ weekStart, lessons, selectedDay, onSelectDay }: WeekStripProps) {
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const today = new Date();

  return (
    <Card className="mb-4">
      <View className="flex-row">
        {days.map((day) => {
          const dayLessons = lessons.filter(
            (l) => l.status !== 'cancelled' && isSameDay(new Date(l.startsAt), day),
          );
          const bookedCount = dayLessons.filter(
            (l) => l.status === 'confirmed' || l.status === 'requested' || l.status === 'completed',
          ).length;
          const hasBooked = bookedCount > 0;
          const hasOpen = dayLessons.some((l) => l.status === 'available');
          // Busier days get a deeper tint so a full day stands out at a glance.
          const density =
            bookedCount === 0
              ? ''
              : bookedCount >= 3
                ? 'bg-primary/30'
                : bookedCount === 2
                  ? 'bg-primary/20'
                  : 'bg-primary/10';
          const isSelected = selectedDay ? isSameDay(day, selectedDay) : false;
          const isToday = isSameDay(day, today);
          return (
            <Pressable
              key={day.toISOString()}
              onPress={() => onSelectDay(day)}
              className={`m-0.5 h-14 flex-1 items-center justify-center rounded-button ${
                isSelected ? 'bg-primary shadow-md' : isToday ? 'bg-primary-light' : density
              }`}
            >
              <Text
                className={`text-[10px] font-semibold uppercase ${
                  isSelected ? 'text-white' : 'text-ink-tertiary'
                }`}
              >
                {formatWeekdayNarrow(day)}
              </Text>
              <Text
                className={`text-sm font-semibold ${
                  isSelected ? 'text-white' : isToday ? 'text-primary' : 'text-ink'
                }`}
              >
                {day.getDate()}
              </Text>
              <View className="mt-0.5 h-1.5 flex-row gap-0.5">
                {hasBooked && (
                  <View
                    className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-primary'}`}
                  />
                )}
                {hasOpen && (
                  <View
                    className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-success'}`}
                  />
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
