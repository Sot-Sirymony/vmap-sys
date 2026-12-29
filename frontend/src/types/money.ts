import type { Currency } from './situation';

// V134 (FR-134-25 to FR-134-31): amounts, for their owner only.

export type StepCost = {
  stepId: number;
  currency: Currency;
  /** null is "not known"; 0 is free. */
  estimatedCost: number | null;
  paidCost: number | null;
  paidOn: string | null;
};

export type DreamMoney = {
  currency: Currency;
  moneyLeft: number | null;
  moneyMonthly: number | null;
  givenOn: string | null;
  /** What the count says is left now; null when no money is given. */
  leftNow: number | null;
  total: number;
  paid: number;
  withoutDate: number;
  withoutCost: number;
  goals: { goalId: number; total: number; withoutCost: number }[];
  steps: StepCost[];
};

export type DreamMoneyRequest = { currency: Currency; moneyLeft: number | null; moneyMonthly: number | null };

export type EarlyWarningKind = 'MONEY_SHORT' | 'HOURS' | 'COSTS_MISSING' | 'TOP_GAP' | 'NO_HELPER' | 'SITUATION_OLD';

export type WarningItem = { id: number; title: string; cost: number | null; date: string | null; fitsFrom: string | null };

export type EarlyWarning = {
  kind: EarlyWarningKind;
  figures: string;
  hidden: boolean;
  on: string | null;
  amount: number | null;
  currency: Currency | null;
  count: number;
  items: WarningItem[];
};
