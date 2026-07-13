import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { addDays, formatWeekdayNarrow, isSameDay, startOfWeek } from '@/lib/dates';
import type { Lesson } from '@/types';

interface MonthViewProps {
  monthStart: Date;
  lessons: Lesson[];
  selectedDay: Date | null;
  onSelectDay: (day: Date) => void;
}

/** Monthly grid: tap a day to open its hour-by-hour detail. */
export function MonthView({ monthStart, lessons, selectedDay, onSelectDay }: MonthViewProps) {
  const weeks = useMemo(() => {
    const first = startOfWeek(monthStart);
    const rows: Date[][] = [];
    let cursor = first;
    while (cursor.getMonth() === monthStart.getMonth() || rows.length === 0) {
      rows.push(Array.from({ length: 7 }, (_, i) => addDays(cursor, i)));
      cursor = addDays(cursor, 7);
      if (rows.length > 6) break;
    }
    return rows;
  }, [monthStart]);

  const weekdayLabels = useMemo(() => {
    const monday = startOfWeek(new Date());
    return Array.from({ length: 7 }, (_, i) => formatWeekdayNarrow(addDays(monday, i)));
  }, []);

  const today = new Date();

  return (
    <Card>
      <View className="mb-1 flex-row">
        {weekdayLabels.map((label, i) => (
          <Text
            key={i}
            className="flex-1 text-center text-xs font-semibold uppercase text-ink-tertiary"
          >
            {label}
          </Text>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <View key={wi} className="flex-row">
          {week.map((day) => {
            const inMonth = day.getMonth() === monthStart.getMonth();
            const dayLessons = lessons.filter(
              (l) => l.status !== 'cancelled' && isSameDay(new Date(l.startsAt), day),
            );
            const bookedCount = dayLessons.filter(
              (l) => l.status === 'confirmed' || l.status === 'requested' || l.status === 'completed',
            ).length;
            const hasBooked = bookedCount > 0;
            const hasOpen = dayLessons.some((l) => l.status === 'available');
            // Busier days get a deeper tint so a full week stands out at a glance.
            const density =
              !inMonth || bookedCount === 0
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
                onPress={() => inMonth && onSelectDay(day)}
                className={`m-0.5 h-12 flex-1 items-center justify-center rounded-button ${
                  isSelected ? 'bg-primary shadow-md' : isToday ? 'bg-primary-light' : density
                }`}
              >
                <Text
                  className={`text-sm font-semibold ${
                    isSelected
                      ? 'text-white'
                      : inMonth
                        ? isToday
                          ? 'text-primary'
                          : 'text-ink'
                        : 'text-ink-tertiary'
                  }`}
                >
                  {day.getDate()}
                </Text>
                <View className="mt-0.5 h-1.5 flex-row gap-0.5">
                  {inMonth && hasBooked && (
                    <View
                      className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-primary'}`}
                    />
                  )}
                  {inMonth && hasOpen && (
                    <View
                      className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-success'}`}
                    />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </Card>
  );
}
