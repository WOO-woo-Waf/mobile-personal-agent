export type BudgetInput = {
  expenditure: number;
  intake: number;
  minDeficit: number;
  maxDeficit: number;
  planned: number;
};

// Compare in thousandths of a kcal so that decimal input at a boundary stays inside.
function milli(value: number, name: string): number {
  const scaled = Math.round(value * 1000);
  if (!Number.isFinite(value) || value < 0 || !Number.isSafeInteger(scaled) ||
      scaled > Number.MAX_SAFE_INTEGER / 4) {
    throw new Error(name + '应为有效的非负数。');
  }
  return scaled;
}

export function calculateBudget(input: BudgetInput) {
  const total = milli(input.expenditure, '预计全天消耗');
  const eaten = milli(input.intake, '已摄入');
  const low = milli(input.minDeficit, '缺口下限');
  const high = milli(input.maxDeficit, '缺口上限');
  const planned = milli(input.planned, '拟用餐热量');
  if (total === 0) throw new Error('请填写大于零的预计全天消耗。');
  if (low > high) throw new Error('缺口下限不能高于上限。');
  if (high >= total) throw new Error('目标会使预计摄入量降至零或以下，请重新核对。');
  const after = total - eaten - planned;
  const status: 'within' | 'above' | 'below' =
    after < low ? 'below' : after > high ? 'above' : 'within';
  return {
    remainingLow: (total - eaten - high) / 1000,
    remainingHigh: (total - eaten - low) / 1000,
    estimatedDeficit: after / 1000,
    status,
  };
}
