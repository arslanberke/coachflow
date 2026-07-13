import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useMyPackages } from '@/features/packages/hooks/use-packages';
import { showAlert } from '@/lib/alert';
import { csvField, downloadTextFile } from '@/lib/download';
import { localeFor, useI18n } from '@/lib/i18n';
import type { LessonPackage } from '@/types';

interface MonthEntry {
  key: string;
  label: string;
  revenueCents: number;
  count: number;
}

function groupByMonth(packages: LessonPackage[], locale: string): MonthEntry[] {
  const byMonth = new Map<string, MonthEntry>();
  for (const pkg of packages) {
    const date = new Date(pkg.createdAt);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const entry = byMonth.get(key) ?? {
      key,
      label: date.toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
      revenueCents: 0,
      count: 0,
    };
    entry.revenueCents += pkg.priceCents ?? 0;
    entry.count += 1;
    byMonth.set(key, entry);
  }
  return [...byMonth.values()].sort((a, b) => b.key.localeCompare(a.key));
}

function toCsv(packages: LessonPackage[]): string {
  const header = 'date,student,lessons,price_try,paid';
  const rows = [...packages]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((pkg) =>
      [
        pkg.createdAt.slice(0, 10),
        csvField(pkg.studentName),
        pkg.totalLessons,
        pkg.priceCents == null ? '' : pkg.priceCents / 100,
        pkg.isPaid ? 'yes' : 'no',
      ].join(','),
    );
  return [header, ...rows].join('\n');
}

/** Coach dashboard: package revenue broken down by month, newest first. */
export function EarningsHistoryCard() {
  const { t, language } = useI18n();
  const { data: packages } = useMyPackages();

  const months = groupByMonth(packages ?? [], localeFor(language)).slice(0, 12);
  if (months.length === 0) return null;

  const handleExport = async () => {
    try {
      await downloadTextFile('coachflow-earnings.csv', 'text/csv', toCsv(packages ?? []));
    } catch (error) {
      showAlert(t('stats.couldNotExport'), error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <View className="mb-4">
      <Text className="mb-2 text-lg font-semibold text-ink">{t('stats.earningsHistory')}</Text>
      <Card>
        {months.map((month, index) => (
          <View
            key={month.key}
            className={`flex-row items-center justify-between ${index > 0 ? 'mt-2' : ''}`}
          >
            <View>
              <Text className="text-base font-semibold text-ink">{month.label}</Text>
              <Text className="text-xs text-ink-tertiary">
                {month.count === 1 ? t('stats.pkgOne') : t('stats.pkgMany', { count: month.count })}
              </Text>
            </View>
            <Text className="text-base font-semibold text-ink">
              {(month.revenueCents / 100).toLocaleString()} TRY
            </Text>
          </View>
        ))}
        <View className="mt-3">
          <Button title={t('stats.exportCsv')} variant="secondary" onPress={handleExport} />
        </View>
      </Card>
    </View>
  );
}
