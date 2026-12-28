import type { Material, MaterialInput } from '../types/masters';
import { apiDelete, apiGet, apiPost, apiPut } from './http';
import { num, stampOf, str, type Raw } from './crud';

const toMaterial = (raw: unknown): Material => ({ id: num((raw as Raw).id), name: str((raw as Raw).name), ...stampOf(raw as Raw) });

/** Table add_material: /api/materials. Edit (PUT) is for managers; the legacy app had none. */
export const materialsApi = {
  list: async (): Promise<Material[]> => (await apiGet<unknown[]>('/materials')).map(toMaterial),
  create: async (input: MaterialInput): Promise<Material> => toMaterial(await apiPost('/materials', input)),
  update: async (id: number, input: MaterialInput): Promise<Material> => toMaterial(await apiPut(`/materials/${id}`, input)),
  remove: (id: number): Promise<void> => apiDelete(`/materials/${id}`),
};
