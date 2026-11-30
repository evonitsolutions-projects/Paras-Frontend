import type { AvailableStatus, DocKey, Vehicle, VehicleExpiry, VehicleFiles, VehicleInput } from '../types/vehicle';
import { apiDelete, apiGet, http } from './http';
import { num, str, type Raw } from './crud';
import { downloadFile, fileUrl, toFormData } from './files';

const status = (v: unknown): AvailableStatus => (num(v) === 2 ? 2 : 1);

export const toVehicle = (raw: unknown): Vehicle => {
  const r = raw as Raw;
  return {
    id: num(r.id), vehicleNo: str(r.vehicleNo), chesisNo: str(r.chesisNo), ownerName: str(r.ownerName), type: str(r.type),
    brand: str(r.brand), mobile: str(r.mobile), capacity: str(r.capacity),
    rcBook: str(r.rcBook), license: str(r.license), insurance: str(r.insurance), puc: str(r.puc),
    registerDate: str(r.registerDate), availableStatus: status(r.availableStatus),
    rcEx: str(r.rcEx), licenseEx: str(r.licenseEx), insuranceEx: str(r.insuranceEx), pucEx: str(r.pucEx),
  };
};

export const toVehicleExpiry = (raw: unknown): VehicleExpiry => {
  const r = raw as Raw;
  return {
    id: num(r.id), vehicleNo: str(r.vehicleNo), ownerName: str(r.ownerName),
    rcEx: str(r.rcEx), insuranceEx: str(r.insuranceEx), licenseEx: str(r.licenseEx), pucEx: str(r.pucEx),
    rcBook: str(r.rcBook), insurance: str(r.insurance), license: str(r.license), puc: str(r.puc),
  };
};

/** Multipart body: the text fields plus the chosen files (field names = DocKey, as the backend expects). */
const body = (input: VehicleInput, files: VehicleFiles) => toFormData({ ...input }, files);

export interface VehicleFilter { from?: string; to?: string }

/**
 * Table add_vehical: /api/vehicles. Documents are uploaded as multipart files; on update a document without a new
 * file keeps the stored one (backend). Delete is 409 while tripsheets reference the vehicle.
 */
export const vehiclesApi = {
  /** GET /vehicles (?from&to on the register date; blank bounds are left out). */
  list: async (filter: VehicleFilter = {}): Promise<Vehicle[]> => {
    const params: Record<string, string> = {};
    if (filter.from) params.from = filter.from;
    if (filter.to) params.to = filter.to;
    return (await apiGet<unknown[]>('/vehicles', params)).map(toVehicle);
  },
  get: async (id: number): Promise<Vehicle> => toVehicle(await apiGet<unknown>(`/vehicles/${id}`)),
  /** POST /vehicles (multipart; all four files required). */
  create: async (input: VehicleInput, files: VehicleFiles): Promise<Vehicle> =>
    toVehicle((await http.post<unknown>('/vehicles', body(input, files))).data),
  /** PUT /vehicles/:id (multipart; only the chosen files replace stored documents). */
  update: async (id: number, input: VehicleInput, files: VehicleFiles = {}): Promise<Vehicle> =>
    toVehicle((await http.put<unknown>(`/vehicles/${id}`, body(input, files))).data),
  remove: (id: number): Promise<void> => apiDelete(`/vehicles/${id}`),
  /** Vehicles offered on the tripsheet form (available_status 1): GET /vehicles/available. */
  available: async (): Promise<Vehicle[]> => (await apiGet<unknown[]>('/vehicles/available')).map(toVehicle),
  /** view_expiry rows: GET /vehicles/expiry. */
  expiry: async (): Promise<VehicleExpiry[]> => (await apiGet<unknown[]>('/vehicles/expiry')).map(toVehicleExpiry),
  /** Authed download of one stored document (GET /vehicles/:id/documents/:doc). */
  download: (id: number, doc: DocKey): Promise<void> => downloadFile(`/vehicles/${id}/documents/${doc}`, doc),
  /** URL of that route (link href). */
  documentUrl: (id: number, doc: DocKey): string => fileUrl(`/vehicles/${id}/documents/${doc}`),
};
