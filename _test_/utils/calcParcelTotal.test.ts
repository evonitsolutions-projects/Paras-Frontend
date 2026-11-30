import { calcParcelTotal, calcAmtPending, FIXED_CHARGE } from '../../src/utils/calcParcelTotal';
import { joinSlots, packageCount, splitSlots } from '../../src/utils/parcelSlots';
import { formatMoney } from '../../src/utils/formatMoney';

describe('calcParcelTotal', () => {
  it('adds freight, hamali, cross amount, other charges and the fixed 10', () => {
    expect(FIXED_CHARGE).toBe(10);
    expect(calcParcelTotal({ freight: 500, hamali: 50, crossAmount: 30, otherCharges: 20 })).toBe(610);
  });
  it('is 10 when all charges are zero', () => {
    expect(calcParcelTotal({ freight: 0, hamali: 0, crossAmount: 0, otherCharges: 0 })).toBe(10);
  });
  it('avoids float drift', () => {
    expect(calcParcelTotal({ freight: 0.1, hamali: 0.2, crossAmount: 0, otherCharges: 0 })).toBe(10.3);
  });
  it('treats non-finite inputs as 0', () => {
    expect(calcParcelTotal({ freight: NaN, hamali: 5, crossAmount: Infinity, otherCharges: 0 })).toBe(15);
  });
});

describe('calcAmtPending', () => {
  it('is total minus paid, and goes negative when overpaid', () => {
    expect(calcAmtPending(580, 200)).toBe(380);
    expect(calcAmtPending(580, 580)).toBe(0);
    expect(calcAmtPending(100, 150)).toBe(-50);
  });
});

describe('parcel slots', () => {
  it('joins up to three slots with commas, padding empties', () => {
    expect(joinSlots(['DAG', '', ''])).toBe('DAG,,');
    expect(joinSlots(['A', 'B', 'C'])).toBe('A,B,C');
    expect(joinSlots(['A'])).toBe('A,,');
  });
  it('splits into exactly three slots', () => {
    expect(splitSlots('DAG,,')).toEqual(['DAG', '', '']);
    expect(splitSlots('')).toEqual(['', '', '']);
    expect(splitSlots('A,B,C,D')).toEqual(['A', 'B', 'C']);
  });
  it('sums package slots like p1.php', () => {
    expect(packageCount('3,4,')).toBe(7);
    expect(packageCount('3,,')).toBe(3);
    expect(packageCount('')).toBe(0);
  });
});

describe('formatMoney', () => {
  it('formats rupees with Indian grouping', () => {
    expect(formatMoney(123456)).toBe('₹1,23,456.00');
    expect(formatMoney(10.5)).toBe('₹10.50');
  });
});
