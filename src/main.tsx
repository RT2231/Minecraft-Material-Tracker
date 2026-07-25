import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BarChart3, Box, CheckCircle2, Download, Layers, Search, UploadCloud, Users } from 'lucide-react';
import './styles.css';

type Material = {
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
  status?: 'added' | 'removed' | 'changed' | 'unchanged';
};

type Filter = 'all' | 'missing' | 'complete' | 'incomplete';
type SortKey = 'name' | 'requiredCount' | 'missing' | 'layer';

const sampleCsv = `Name,ItemId,Count,Layer,StackSize,Type,Container\nStone,minecraft:stone,1523,1,64,Block,\nOak Planks,minecraft:oak_planks,384,2,64,Block,\nTorch,minecraft:torch,96,3,64,Utility,`;

const seedMaterials = parseImport(sampleCsv);

function toNumber(value: string | undefined, fallback = 0) {
  const parsed = Number(String(value ?? '').replace(/,/g, '').trim());
  return Number.isFinite(parsed) ? parsed : fallback;
}

function splitCsvLine(line: string) {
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

function parseImport(input: string): Material[] {
  const lines = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return [];

  const csv = lines[0].toLowerCase().includes('name') && lines[0].includes(',');
  if (csv) {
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

function normalizeMaterial(material: Partial<Material>, index: number): Material {
  const itemId = material.itemId || `custom:${material.name || index}`;
  return {
    id: itemId,
    name: material.name || itemId,
    itemId,
    requiredCount: material.requiredCount ?? 0,
    ownedCount: material.ownedCount ?? 0,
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

function formatStacks(count: number, stackSize: number) {
  const stacks = Math.floor(count / stackSize);
  const remainder = count % stackSize;
  return `${stacks}スタック${remainder}個`;
}

function shulkers(count: number, stackSize: number) {
  return (count / (stackSize * 27)).toFixed(2);
}

function App() {
  const [projectName, setProjectName] = useState('Bloxelizer Build #1');
  const [materials, setMaterials] = useState<Material[]>(seedMaterials);
  const [importText, setImportText] = useState(sampleCsv);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [layer, setLayer] = useState('all');
  const [type, setType] = useState('all');
  const [sortKey, setSortKey] = useState<SortKey>('missing');

  const stats = useMemo(() => {
    const required = materials.filter((m) => m.status !== 'removed').reduce((sum, m) => sum + m.requiredCount, 0);
    const owned = materials.filter((m) => m.status !== 'removed').reduce((sum, m) => sum + Math.min(m.ownedCount, m.requiredCount), 0);
    const complete = materials.filter((m) => m.status !== 'removed' && m.ownedCount >= m.requiredCount).length;
    const missing = Math.max(0, required - owned);
    return { required, owned, missing, complete, incomplete: materials.length - complete, progress: required ? Math.round((owned / required) * 100) : 0 };
  }, [materials]);

  const layers = [...new Set(materials.map((m) => m.layer))];
  const types = [...new Set(materials.map((m) => m.type))];

  const visible = materials
    .filter((m) => query ? `${m.name} ${m.itemId}`.toLowerCase().includes(query.toLowerCase()) : true)
    .filter((m) => filter === 'missing' ? m.requiredCount > m.ownedCount : filter === 'complete' ? m.ownedCount >= m.requiredCount : filter === 'incomplete' ? m.ownedCount < m.requiredCount : true)
    .filter((m) => layer === 'all' || m.layer === layer)
    .filter((m) => type === 'all' || m.type === type)
    .sort((a, b) => sortKey === 'name' ? a.name.localeCompare(b.name) : sortKey === 'layer' ? String(a.layer).localeCompare(String(b.layer), undefined, { numeric: true }) : sortKey === 'requiredCount' ? b.requiredCount - a.requiredCount : (b.requiredCount - b.ownedCount) - (a.requiredCount - a.ownedCount));

  function updateOwned(id: string, value: number | ((current: number) => number)) {
    setMaterials((current) => current.map((m) => m.id === id ? { ...m, ownedCount: Math.max(0, typeof value === 'function' ? value(m.ownedCount) : value) } : m));
  }

  function updateField(id: string, field: keyof Material, value: string) {
    setMaterials((current) => current.map((m) => m.id === id ? { ...m, [field]: value } : m));
  }

  function importMaterials(merge: boolean) {
    const incoming = parseImport(importText);
    if (!merge) {
      setMaterials(incoming);
      return;
    }
    setMaterials((current) => {
      const byId = new Map(current.map((m) => [m.itemId, m]));
      const incomingIds = new Set(incoming.map((m) => m.itemId));
      const merged = incoming.map((next) => {
        const previous = byId.get(next.itemId);
        return previous ? { ...next, ownedCount: previous.ownedCount, assignee: previous.assignee, comment: previous.comment, storage: previous.storage, chest: previous.chest, status: (previous.requiredCount !== next.requiredCount ? 'changed' : 'unchanged') as Material['status'] } : { ...next, status: 'added' as const };
      });
      const removed = current.filter((m) => !incomingIds.has(m.itemId)).map((m) => ({ ...m, status: 'removed' as const }));
      return [...merged, ...removed];
    });
  }

  return <main>
    <header className="hero">
      <div><p className="eyebrow">Bloxelizer workflow companion</p><h1>Minecraft Material Tracker</h1><p>CSV/TXTの素材リストを読み込み、所持数・不足数・レイヤー進捗・担当者・チェスト位置を一画面で管理します。</p></div>
      <div className="project-card"><label>Project</label><input value={projectName} onChange={(e) => setProjectName(e.target.value)} /><small>ローカル自動保存 / Supabase同期予定</small></div>
    </header>

    <section className="stats">
      <Stat icon={<BarChart3 />} label="全体進捗" value={`${stats.progress}%`} />
      <Stat icon={<Box />} label="必要素材総数" value={stats.required.toLocaleString()} />
      <Stat icon={<CheckCircle2 />} label="所持素材総数" value={stats.owned.toLocaleString()} />
      <Stat icon={<UploadCloud />} label="不足素材総数" value={stats.missing.toLocaleString()} />
      <Stat icon={<Layers />} label="完了 / 未完了" value={`${stats.complete} / ${stats.incomplete}`} />
      <Stat icon={<Users />} label="建築完成率" value={`${stats.progress}%`} />
    </section>

    <section className="panel import-panel"><div><h2>CSV・TXTインポート / 差分更新</h2><p>再インポートでは所持数・担当者・コメント・保管場所を維持し、追加・変更・削除素材を表示します。</p></div><textarea value={importText} onChange={(e) => setImportText(e.target.value)} /><div className="actions"><button onClick={() => importMaterials(false)}>新規インポート</button><button className="primary" onClick={() => importMaterials(true)}>CSV差分更新</button><button onClick={() => navigator.clipboard?.writeText(importText)}>入力をコピー</button></div></section>

    <section className="toolbar"><div className="search"><Search size={18}/><input placeholder="素材名またはItem IDで検索" value={query} onChange={(e) => setQuery(e.target.value)} /></div><select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}><option value="all">すべて</option><option value="missing">不足のみ</option><option value="complete">完了のみ</option><option value="incomplete">未完了</option></select><select value={layer} onChange={(e) => setLayer(e.target.value)}><option value="all">全レイヤー</option>{layers.map((l) => <option key={l}>{l}</option>)}</select><select value={type} onChange={(e) => setType(e.target.value)}><option value="all">全ブロック種類</option>{types.map((t) => <option key={t}>{t}</option>)}</select><select value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)}><option value="missing">不足数順</option><option value="name">名前順</option><option value="requiredCount">必要数順</option><option value="layer">レイヤー順</option></select></section>

    <section className="materials">{visible.map((m) => {
      const missing = Math.max(0, m.requiredCount - m.ownedCount);
      const progress = m.requiredCount ? Math.min(100, Math.round((m.ownedCount / m.requiredCount) * 100)) : 100;
      return <article className={`material ${m.status ?? ''}`} key={m.id}><div className="material-head"><div><span className="badge">Layer {m.layer}</span><span className="badge muted">{m.type}</span>{m.status && <span className="badge status">{m.status}</span>}<h3>{m.name}</h3><code>{m.itemId}</code></div><strong>{progress}%</strong></div><div className="progress"><span style={{ width: `${progress}%` }} /></div><div className="grid"><Metric label="必要" value={m.requiredCount}/><Metric label="所持" value={m.ownedCount}/><Metric label="不足" value={missing}/><Metric label="スタック" value={formatStacks(m.requiredCount, m.stackSize)}/><Metric label="シュルカー" value={`${shulkers(m.requiredCount, m.stackSize)}箱`}/></div><div className="counter"><button onClick={() => updateOwned(m.id, (v) => v - 64)}>-64</button><button onClick={() => updateOwned(m.id, (v) => v - 1)}>-1</button><input type="number" value={m.ownedCount} onChange={(e) => updateOwned(m.id, Number(e.target.value))}/><button onClick={() => updateOwned(m.id, (v) => v + 1)}>+1</button><button onClick={() => updateOwned(m.id, (v) => v + 64)}>+64</button></div><div className="collab"><input placeholder="担当者" value={m.assignee} onChange={(e) => updateField(m.id, 'assignee', e.target.value)} /><input placeholder="倉庫" value={m.storage} onChange={(e) => updateField(m.id, 'storage', e.target.value)} /><input placeholder="チェスト番号" value={m.chest} onChange={(e) => updateField(m.id, 'chest', e.target.value)} /><input placeholder="コメント / 入手メモ" value={m.comment} onChange={(e) => updateField(m.id, 'comment', e.target.value)} /></div></article>;
    })}</section>
  </main>;
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) { return <div className="stat">{icon}<span>{label}</span><strong>{value}</strong></div>; }
function Metric({ label, value }: { label: string; value: string | number }) { return <div><span>{label}</span><strong>{value}</strong></div>; }

createRoot(document.getElementById('root')!).render(<App />);
