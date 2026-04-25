'use client';

import { formatCurrency } from '@/lib/utils-client';

interface StatsPanelProps {
  totalSavingsInCents: number;
  vaultCount: number;
  pendingPenalties: number;
  pendingPenaltiesAmountInCents: number;
}

export function StatsPanel({
  totalSavingsInCents,
  vaultCount,
  pendingPenalties,
  pendingPenaltiesAmountInCents,
}: StatsPanelProps) {
  const stats = [
    {
      label: 'Total épargné',
      value: formatCurrency(totalSavingsInCents),
      color: 'bg-green-50',
    },
    {
      label: 'Coffres Discipline actifs',
      value: vaultCount.toString(),
      color: 'bg-blue-50',
    },
    {
      label: 'Pénalités dues',
      value: pendingPenalties > 0 ? formatCurrency(pendingPenaltiesAmountInCents) : 'Aucune',
      color: 'bg-orange-50',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className={`rounded-lg p-6 ${stat.color} border border-gray-200`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">{stat.label}</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">
                {stat.value}
              </p>
            </div>

          </div>
        </div>
      ))}
    </div>
  );
}
