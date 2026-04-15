import type { IncludedResource, JsonApiRelationship } from '../api/loan-service';

export const getRelId = (relationships: Record<string, JsonApiRelationship> | undefined, name: string): string | undefined => {
  const rel = relationships?.[name]?.data;
  return rel && !Array.isArray(rel) ? rel.id : undefined;
};

export const findIncluded = <T extends Record<string, unknown>>(
  included: IncludedResource[] | undefined,
  type: string,
  id: string | undefined
): T | undefined => {
  if (!included || !id) return undefined;
  const match = included.find((i) => i.type === type && String(i.id) === String(id));
  return match?.attributes as unknown as T | undefined;
};
