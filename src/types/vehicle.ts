/** add_vehical.available_status: 1 = Available, 2 = Not Available. */
export type AvailableStatus = 1 | 2;

/** One row of the legacy `add_vehical` table. Document fields hold the stored file name ('' = none); download via the API. */
export interface Vehicle {
  /** vehical_id (shown as Sr.No). */
  id: number;
  vehicleNo: string;
  chesisNo: string;
  ownerName: string;
  /** type_of_vehical (a name from the vehicles type list). */
  type: string;
  brand: string;
  mobile: string;
  capacity: string;
  rcBook: string;
  license: string;
  insurance: string;
  /** upload_puc */
  puc: string;
  /** ISO date, YYYY-MM-DD (register_date). */
  registerDate: string;
  availableStatus: AvailableStatus;
  /** ISO dates, YYYY-MM-DD (rc_ex, license_ex, insurance_ex, puc_ex). */
  rcEx: string;
  licenseEx: string;
  insuranceEx: string;
  pucEx: string;
}

/** Text fields sent with the multipart create/update (documents travel as files, see VehicleFiles). */
export type VehicleInput = Omit<Vehicle, 'id' | DocKey>;

/** Chosen document files. Create needs all four; on update a missing file keeps the stored document. */
export type VehicleFiles = Partial<Record<DocKey, File>>;

/** One row of view_expiry (GET /vehicles/expiry). */
export type VehicleExpiry = Pick<Vehicle, 'id' | 'vehicleNo' | 'ownerName' | 'rcEx' | 'insuranceEx' | 'licenseEx' | 'pucEx' | DocKey>;

/** One row of the legacy `vehicles` table: the vehicle-type dropdown list. */
export interface VehicleType { id: number; name: string }

export type DocKey = 'rcBook' | 'license' | 'insurance' | 'puc';
