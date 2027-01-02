import type { DreamMoney, EarlyWarning, StepCost } from '../types/money';

/** V134: valid amounts with sensible defaults, for tests. */
export function aMoney(overrides: Partial<DreamMoney> = {}): DreamMoney {
  return {
    currency: 'USD', moneyLeft: null, moneyMonthly: null, givenOn: null, leftNow: null, total: 0, paid: 0, withoutDate: 0, withoutCost: 0,
    goals: [], steps: [], ...overrides,
  };
}

export function aCost(overrides: Partial<StepCost> = {}): StepCost {
  return { stepId: 5, currency: 'USD', estimatedCost: null, paidCost: null, paidOn: null, ...overrides };
}

export function aWarning(overrides: Partial<EarlyWarning> = {}): EarlyWarning {
  return {
    kind: 'MONEY_SHORT', figures: 'f1', hidden: false, on: '2027-02-01', amount: 100, currency: 'USD', count: 2,
    items: [
      { id: 7, title: 'Course', cost: 900, date: '2027-02-10', fitsFrom: '2027-03-01' },
      { id: 6, title: 'Laptop', cost: 500, date: '2027-02-01', fitsFrom: '2027-03-01' },
    ],
    ...overrides,
  };
}
