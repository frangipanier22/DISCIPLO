'use client';

import Link from 'next/link';
import { formatCurrency, getProgressPercentage, daysUntilDate, cn } from '@/lib/utils-client';


interface VaultCardProps {
  id: string;
  name: string;
  balanceInCents: number;
  goalAmount: number;
  lockType: string;
  lockUntilDate: Date | null;
  isActive: boolean;
}

export function VaultCard({
  id,
  name,
  balanceInCents,
  goalAmount,
  lockType,
  lockUntilDate,
  isActive,
}: VaultCardProps) {
  const progress = getProgressPercentage(balanceInCents, goalAmount);
  const daysLeft = lockUntilDate ? daysUntilDate(lockUntilDate) : null;

  return (
    <Link href={`/app/vaults/${id}`}>
      <div
        className={cn(
          'rounded-lg border border-gray-200 bg-white p-6 shadow transition-shadow hover:shadow-lg',
          !isActive && 'opacity-50'
        )}
      >
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900">{name}</h3>
          <p className="text-sm text-gray-600">
            {formatCurrency(balanceInCents)} / {formatCurrency(goalAmount)}
          </p>
        </div>

        {/* Progress bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-gray-600 mb-1">
            <span>Progression</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Lock info */}
        <div className="text-xs text-gray-500">
          {lockType === 'date' && daysLeft !== null && (
            <p>
              Verrouillé jusqu'à {Math.max(daysLeft, 0)} jours
            </p>
          )}
          {lockType === 'goal' && (
            <p>Déverrouillage à l'objectif</p>
          )}
        </div>
      </div>
    </Link>
  );
}
