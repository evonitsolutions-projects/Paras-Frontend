const fmt = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatMoney = (v: number): string => `₹${fmt.format(Number.isFinite(v) ? v : 0)}`;
