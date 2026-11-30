/** The legacy parcel stores its three material / package slots as one comma-joined string ("A,B,"). */
export const SLOTS = 3;

export const joinSlots = (slots: string[]): string => Array.from({ length: SLOTS }, (_, i) => slots[i] ?? '').join(',');

export const splitSlots = (value: string): string[] => {
  const parts = value.split(',');
  return Array.from({ length: SLOTS }, (_, i) => parts[i] ?? '');
};

/** Sum of the package slots (blank or non-numeric slots count as 0), as printed on the receipt. */
export const packageCount = (noOfPackage: string): number =>
  splitSlots(noOfPackage).reduce((sum, s) => sum + (Number.parseFloat(s) || 0), 0);
