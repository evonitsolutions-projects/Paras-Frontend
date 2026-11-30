import type { Material, MaterialInput } from '../types/masters';
import { apiDelete, apiGet, apiPost } from './http';
import { num, str, type Raw } from './crud';

const toMaterial = (raw: unknown): Material => ({ id: num((raw as Raw).id), name: str((raw as Raw).name) });

/** Table add_material: /api/materials (the legacy app has no edit). */
export const materialsApi = {
  list: async (): Promise<Material[]> => (await apiGet<unknown[]>('/materials')).map(toMaterial),
  create: async (input: MaterialInput): Promise<Material> => toMaterial(await apiPost('/materials', input)),
  remove: (id: number): Promise<void> => apiDelete(`/materials/${id}`),
};
