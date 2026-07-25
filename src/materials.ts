import type { Material } from './types';

export const sampleCsv = `Name,ItemId,Count,Layer,StackSize,Type,Container\nStone,minecraft:stone,1523,1,64,Block,\nOak Planks,minecraft:oak_planks,384,2,64,Block,\nTorch,minecraft:torch,96,3,64,Utility,`;

export function toNumber(value: string | undefined, fallback = 0) {
  const parsed = Number(String(value ?? '').replace(/,/g, '').trim());
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function splitCsvLine(line: string) {
  const cells: string[] = [];
  let current = '';
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"' && quoted && next === '"') {
      current += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

export function normalizeMaterial(material: Partial<Material>, index: number): Material {
  const name = material.name?.trim() || `Material ${index + 1}`;
  const itemId = material.itemId?.trim() || `custom:${name.toLowerCase().replaceAll(' ', '_')}`;

  return {
    id: itemId,
    name,
    itemId,
    requiredCount: Math.max(0, material.requiredCount ?? 0),
    ownedCount: Math.max(0, material.ownedCount ?? 0),
    layer: material.layer || '未設定',
    stackSize: material.stackSize || 64,
    type: material.type || 'Block',
    container: material.container || '',
    assignee: material.assignee || '',
    comment: material.comment || '',
    storage: material.storage || '',
    chest: material.chest || '',
    status: material.status,
  };
}

export function parseImport(input: string): Material[] {
  const lines = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return [];

  const firstLine = lines[0].toLowerCase();
  const csvWithHeaders = firstLine.includes('name') && lines[0].includes(',');

  if (csvWithHeaders) {
    const headers = splitCsvLine(lines[0]).map((header) => header.toLowerCase());

    return lines.slice(1).map((line, index) => {
      const cells = splitCsvLine(line);
      const get = (key: string) => cells[headers.indexOf(key.toLowerCase())] ?? '';

      return normalizeMaterial({
        name: get('Name'),
        itemId: get('ItemId'),
        requiredCount: toNumber(get('Count')),
        layer: get('Layer'),
        stackSize: toNumber(get('StackSize'), 64),
        type: get('Type'),
        container: get('Container'),
      }, index);
    });
  }

  return lines.map((line, index) => {
    const [namePart, countPart] = line.split(/\s*[x×:]\s*|\s{2,}/);

    return normalizeMaterial({
      name: namePart,
      itemId: namePart.toLowerCase().replaceAll(' ', '_'),
      requiredCount: toNumber(countPart, 1),
      layer: '未設定',
      stackSize: 64,
      type: 'Block',
      container: '',
    }, index);
  });
}

export function mergeImportedMaterials(current: Material[], incoming: Material[]): Material[] {
  const byId = new Map(current.map((material) => [material.itemId, material]));
  const incomingIds = new Set(incoming.map((material) => material.itemId));

  const merged = incoming.map((next) => {
    const previous = byId.get(next.itemId);

    if (!previous) {
      return { ...next, status: 'added' as const };
    }

    return {
      ...next,
      ownedCount: previous.ownedCount,
      assignee: previous.assignee,
      comment: previous.comment,
      storage: previous.storage,
      chest: previous.chest,
      status: previous.requiredCount !== next.requiredCount ? 'changed' as const : 'unchanged' as const,
    };
  });

  const removed = current
    .filter((material) => !incomingIds.has(material.itemId))
    .map((material) => ({ ...material, status: 'removed' as const }));

  return [...merged, ...removed];
}
