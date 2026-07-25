export type MaterialStatus = 'added' | 'removed' | 'changed' | 'unchanged';

export type Material = {
  id: string;
  name: string;
  itemId: string;
  requiredCount: number;
  ownedCount: number;
  layer: string;
  stackSize: number;
  type: string;
  container: string;
  assignee: string;
  comment: string;
  storage: string;
  chest: string;
  status?: MaterialStatus;
};

export type Filter = 'all' | 'missing' | 'complete' | 'incomplete';
export type SortKey = 'name' | 'requiredCount' | 'missing' | 'layer';
