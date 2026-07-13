import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { useThemeColors } from '@/constants/theme';
import { useCompletedThisMonth } from '@/features/lessons/hooks/use-lessons';
import { useMyPackages, usePackagesThisMonth } from '@/features/packages/hooks/use-packages';
import { useI18n, type Translate } from '@/lib/i18n';
import type { LessonPackage } from '@/types';

/** Students whose every package is used up (they need to buy a new one). */
function studentsNeedingRenewal(packages: LessonPackage[], t: Translate): string[] {
  const byStudent = new Map<string, LessonPackage[]>();
  for (const pkg of packages) {
    const list = byStudent.get(pkg.studentId) ?? [];
    list.push(pkg);
    byStudent.set(pkg.studentId, list);
  }
  const names: string[] = [];
  for (const list of byStudent.values()) {
    if (list.every((pkg) => pkg.usedLessons >= pkg.totalLessons)) {
      names.push(list[0].studentName ?? t('stats.unknownStudent'));
    }
  }
  return names;
}

/** Small stat tile with an accent icon circle and a big number. */
function StatCard({
  icon,
  label,
  value,
  caption,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  caption?: string;
}) {
  const colors = useThemeColors();
  return (
    <Card className="flex-1">
      <View className="mb-2 h-10 w-10 items-center justify-center rounded-full bg-primary-light">
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <Text className="text-2xl font-bold text-ink">{value}</Text>
      <Text className="text-sm text-ink-secondary">{label}</Text>
      {caption ? <Text className="mt-0.5 text-xs text-ink-tertiary">{caption}</Text> : null}
    </Card>
  );
}

/** Coach dashboard summary: package revenue, lessons this month, renewals due. */
export function CoachStatsCard({ coachId }: { coachId: string }) {
  const { t } = useI18n();
  const { data: allPackages } = useMyPackages();
  const { data: monthPackages } = usePackagesThisMonth(coachId);
  const { data: completedThisMonth } = useCompletedThisMonth(coachId);

  const sold = monthPackages ?? [];
  const revenueCents = sold.reduce((sum, pkg) => sum + (pkg.priceCents ?? 0), 0);
  const renewals = studentsNeedingRenewal(allPackages ?? [], t);
  const unpaid = (allPackages ?? []).filter((pkg) => !pkg.isPaid);

  return (
    <View className="mb-4">
      <Text className="mb-2 text-lg font-semibold text-ink">{t('stats.thisMonth')}</Text>
      <View className="mb-2 flex-row gap-2">
        <StatCard
          icon="cash-outline"
          value={`${(revenueCents / 100).toLocaleString()} TRY`}
          label={t('stats.packageSales')}
          caption={
            sold.length === 1 ? t('stats.soldOne') : t('stats.soldMany', { count: sold.length })
          }
        />
        <StatCard
          icon="checkmark-done-outline"
          value={String(completedThisMonth ?? 0)}
          label={t('stats.lessonsCompleted')}
        />
      </View>
      {renewals.length > 0 && (
        <Card className="mb-2">
          <Text className="text-base font-semibold text-ink">{t('stats.renewalsNeeded')}</Text>
          <Text className="text-sm leading-5 text-ink-secondary">
            {t('stats.renewalsBody', { names: renewals.join(', ') })}
          </Text>
        </Card>
      )}
      {unpaid.length > 0 && (
        <Card>
          <Text className="text-base font-semibold text-ink">{t('stats.pendingPayments')}</Text>
          {unpaid.map((pkg) => (
            <Text key={pkg.id} className="mt-1 text-sm leading-5 text-ink-secondary">
              {pkg.studentName ?? t('stats.unknownStudent')} — {pkg.totalLessons} {t('stats.lessonsWord')}
              {pkg.priceCents != null
                ? ` (${(pkg.priceCents / 100).toLocaleString()} ${pkg.currency})`
                : ''}
            </Text>
          ))}
        </Card>
      )}
    </View>
  );
}
