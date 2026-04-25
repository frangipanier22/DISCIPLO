import { Session } from 'next-auth';

export interface ExtendedSession extends Session {
  user: Session['user'] & {
    id: string;
  };
}

export interface VaultWithBalance {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  goalAmount: number;
  balanceInCents: number;
  lockType: string;
  lockUntilDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export interface Transaction {
  id: string;
  vaultId: string;
  type: 'deposit' | 'withdraw' | 'penalty';
  amountInCents: number;
  note: string | null;
  createdAt: Date;
}

export interface SubscriptionStatus {
  status: 'active' | 'inactive' | 'canceled' | 'past_due';
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
}

export interface DashboardStats {
  totalSavingsInCents: number;
  vaultCount: number;
  pendingPenalties: number;
  pendingPenaltiesAmountInCents: number;
}
