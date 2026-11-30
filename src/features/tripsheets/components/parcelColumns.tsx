import type { PlainColumn } from '../../masters/components';
import type { Parcel } from '../../../types/parcel';

/** The 13 parcel columns shared by add_tripsheet and its print page. */
export function parcelColumns(): PlainColumn<Parcel>[] {
  return [
    { header: 'LR NO', cell: (p) => p.id },
    { header: 'Parcel Date', cell: (p) => p.date },
    { header: 'Material', cell: (p) => p.material },
    { header: 'No Of Pkgs', cell: (p) => p.noOfPackage },
    { header: 'Weight', cell: (p) => p.weight },
    { header: 'Consigner', cell: (p) => p.consignorName },
    { header: 'Consignee', cell: (p) => p.consigneeName },
    { header: 'From Address', cell: (p) => p.consignorAddress },
    { header: 'To Address', cell: (p) => p.toCity },
    { header: 'Total Amt', cell: (p) => p.total },
    { header: 'Total Amt Paid', cell: (p) => (p.statusOfAmount === 1 ? 0 : p.total) },
    { header: 'Total Amt To Pay', cell: (p) => (p.statusOfAmount === 1 ? p.total : 0) },
    { header: 'Status Of Amt', cell: (p) => (p.statusOfAmount === 1 ? 'To Pay' : 'Paid') },
  ];
}
