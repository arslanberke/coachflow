import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { useCompletedThisMonth } from '@/features/lessons/hooks/use-lessons';
import { useMyPackages, usePackagesThisMonth } from '@/features/packages/hooks/use-packages';
import type { LessonPackage } from '@/types';

/** Students whose every package is used up (they need to buy a new one). */
function studentsNeedingRenewal(packages: LessonPackage[]): string[] {
  const byStudent = new Map<string, LessonPackage[]>();
  for (const pkg of packages) {
    const list = byStudent.get(pkg.studentId) ?? [];
    list.push(pkg);
    byStudent.set(pkg.studentId, list);
  }
  const names: string[] = [];
  for (const list of byStudent.values()) {
    if (list.every((pkg) => pkg.usedLessons >= pkg.totalLessons)) {
      names.push(list[0].studentName ?? 'Unknown student');
    }
  }
  return names;
}

/** Coach dashboard summary: package revenue, lessons this month, renewals due. */
export function CoachStatsCard({ coachId }: { coachId: string }) {
  const { data: allPackages } = useMyPackages();
  const { data: monthPackages } = usePackagesThisMonth(coachId);
  const { data: completedThisMonth } = useCompletedThisMonth(coachId);

  const sold = monthPackages ?? [];
  const revenueCents = sold.reduce((sum, pkg) => sum + (pkg.priceCents ?? 0), 0);
  const renewals = studentsNeedingRenewal(allPackages ?? []);
  const unpaid = (allPackages ?? []).filter((pkg) => !pkg.isPaid);

  return (
    <View className="mb-4">
      <Text className="mb-2 text-lg font-semibold text-ink">This month</Text>
      <Card className="mb-2">
        <View className="flex-row justify-between">
          <View>
            <Text className="text-sm text-ink-secondary">Package sales</Text>
            <Text className="text-lg font-semibold text-ink">
              {(revenueCents / 100).toLocaleString()} TRY
            </Text>
            <Text className="text-xs text-ink-tertiary">
              {sold.length} package{sold.length === 1 ? '' : 's'} sold this month
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-sm text-ink-secondary">Lessons completed</Text>
            <Text className="text-lg font-semibold text-ink">{completedThisMonth ?? 0}</Text>
          </View>
        </View>
      </Card>
      {renewals.length > 0 && (
        <Card className="mb-2">
          <Text className="text-base font-semibold text-ink">Renewals needed</Text>
          <Text className="text-sm leading-5 text-ink-secondary">
            {renewals.join(', ')} used up all their lesson credits — time to sell a new package.
          </Text>
        </Card>
      )}
      {unpaid.length > 0 && (
        <Card>
          <Text className="text-base font-semibold text-ink">Pending payments</Text>
          {unpaid.map((pkg) => (
            <Text key={pkg.id} className="mt-1 text-sm leading-5 text-ink-secondary">
              {pkg.studentName ?? 'Unknown student'} — {pkg.totalLessons} lessons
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
