import type { Material } from './types';

export function getMissingCount(material: Material) {
  return Math.max(0, material.requiredCount - material.ownedCount);
}

export function getProgressPercent(material: Material) {
  if (material.requiredCount <= 0) return 100;
  return Math.min(100, Math.round((material.ownedCount / material.requiredCount) * 100));
}

export function formatStacks(count: number, stackSize: number) {
  const stacks = Math.floor(count / stackSize);
  const remainder = count % stackSize;
  return `${stacks}スタック${remainder}個`;
}

export function formatShulkers(count: number, stackSize: number) {
  return `${(count / (stackSize * 27)).toFixed(2)}箱`;
}

export function getDashboardStats(materials: Material[]) {
  const activeMaterials = materials.filter((material) => material.status !== 'removed');
  const required = activeMaterials.reduce((sum, material) => sum + material.requiredCount, 0);
  const owned = activeMaterials.reduce((sum, material) => sum + Math.min(material.ownedCount, material.requiredCount), 0);
  const complete = activeMaterials.filter((material) => material.ownedCount >= material.requiredCount).length;
  const missing = Math.max(0, required - owned);

  return {
    required,
    owned,
    missing,
    complete,
    incomplete: activeMaterials.length - complete,
    progress: required ? Math.round((owned / required) * 100) : 0,
  };
}
