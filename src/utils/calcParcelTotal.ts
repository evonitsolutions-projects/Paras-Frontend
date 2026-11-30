/** The legacy form adds a hard-coded Rs.10 service charge to every total. */
export const FIXED_CHARGE = 10;

const n = (v: number) => (Number.isFinite(v) ? v : 0);
const round2 = (v: number) => Math.round(v * 100) / 100;

export interface Charges { freight: number; hamali: number; crossAmount: number; otherCharges: number }

/** total = freight + hamali + cross amount + other charges + 10. */
export const calcParcelTotal = ({ freight, hamali, crossAmount, otherCharges }: Charges): number =>
  round2(n(freight) + n(hamali) + n(crossAmount) + n(otherCharges) + FIXED_CHARGE);

/** amt_pending = total - amt_paid (negative when overpaid, shown red in the form). */
export const calcAmtPending = (total: number, amtPaid: number): number => round2(n(total) - n(amtPaid));
