'use client';

import { cn } from '@/lib/utils-client';
import { useI18n } from '@/providers/I18nProvider';

interface Transaction {
  id: string;
  type: 'deposit' | 'withdraw' | 'penalty';
  amountInCents: number;
  note: string | null;
  createdAt: Date;
}

interface TransactionHistoryProps {
  transactions: Transaction[];
}

export function TransactionHistory({ transactions }: TransactionHistoryProps) {
  const { formatCurrency, t, lang } = useI18n();
  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'deposit': return t('Dépôt');
      case 'withdraw': return t('Retrait');
      case 'penalty': return t('Pénalité');
      default: return type;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'deposit':
        return 'text-green-600';
      case 'withdraw':
        return 'text-red-600';
      case 'penalty':
        return 'text-orange-600';
      default:
        return 'text-gray-600';
    }
  };

  const getAmountSign = (type: string) => {
    switch (type) {
      case 'deposit':
        return '+';
      case 'withdraw':
        return '-';
      case 'penalty':
        return '-';
      default:
        return '';
    }
  };

  if (transactions.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-center">
        <p className="text-gray-500">{t('Aucune transaction')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {transactions.map((tx) => (
        <div
          key={tx.id}
          className="flex items-center justify-between rounded border border-gray-200 bg-white p-4"
        >
          <div>
            <p className={cn('font-medium', getTypeColor(tx.type))}>
              {getTypeLabel(tx.type)}
            </p>
            {tx.note && <p className="text-sm text-gray-500">{tx.note}</p>}
            <p className="text-xs text-gray-400">
              {new Date(tx.createdAt).toLocaleDateString(lang || 'fr', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
          <p className={cn('font-semibold', getTypeColor(tx.type))}>
            {getAmountSign(tx.type)}
            {formatCurrency(tx.amountInCents)}
          </p>
        </div>
      ))}
    </div>
  );
}
