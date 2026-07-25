import { useMemo, useState } from 'react';
import { BarChart3, Box, CheckCircle2, Layers, Search, UploadCloud, Users } from 'lucide-react';
import { formatShulkers, formatStacks, getDashboardStats, getMissingCount, getProgressPercent } from './calculations';
import { mergeImportedMaterials, parseImport, sampleCsv } from './materials';
import type { Filter, Material, SortKey } from './types';

const seedMaterials = parseImport(sampleCsv);

export function App() {
  const [projectName, setProjectName] = useState('Bloxelizer Build #1');
  const [materials, setMaterials] = useState<Material[]>(seedMaterials);
  const [importText, setImportText] = useState(sampleCsv);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [layer, setLayer] = useState('all');
  const [type, setType] = useState('all');
  const [sortKey, setSortKey] = useState<SortKey>('missing');

  const stats = useMemo(() => getDashboardStats(materials), [materials]);
  const layers = [...new Set(materials.map((material) => material.layer))];
  const types = [...new Set(materials.map((material) => material.type))];

  const visibleMaterials = materials
    .filter((material) => query ? `${material.name} ${material.itemId}`.toLowerCase().includes(query.toLowerCase()) : true)
    .filter((material) => {
      if (filter === 'missing') return getMissingCount(material) > 0;
      if (filter === 'complete') return material.ownedCount >= material.requiredCount;
      if (filter === 'incomplete') return material.ownedCount < material.requiredCount;
      return true;
    })
    .filter((material) => layer === 'all' || material.layer === layer)
    .filter((material) => type === 'all' || material.type === type)
    .sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name);
      if (sortKey === 'layer') return String(a.layer).localeCompare(String(b.layer), undefined, { numeric: true });
      if (sortKey === 'requiredCount') return b.requiredCount - a.requiredCount;
      return getMissingCount(b) - getMissingCount(a);
    });

  function updateOwned(id: string, value: number | ((current: number) => number)) {
    setMaterials((current) => current.map((material) => {
      if (material.id !== id) return material;
      const nextValue = typeof value === 'function' ? value(material.ownedCount) : value;
      return { ...material, ownedCount: Math.max(0, nextValue) };
    }));
  }

  function updateField(id: string, field: keyof Material, value: string) {
    setMaterials((current) => current.map((material) => material.id === id ? { ...material, [field]: value } : material));
  }

  function importMaterials(merge: boolean) {
    const incoming = parseImport(importText);
    setMaterials((current) => merge ? mergeImportedMaterials(current, incoming) : incoming);
  }

  return <main>
    <header className="hero">
      <div>
        <p className="eyebrow">Bloxelizer workflow companion</p>
        <h1>Minecraft Material Tracker</h1>
        <p>CSV/TXTの素材リストを読み込み、所持数・不足数・レイヤー進捗・担当者・チェスト位置を一画面で管理します。</p>
      </div>
      <div className="project-card">
        <label>Project</label>
        <input value={projectName} onChange={(event) => setProjectName(event.target.value)} />
        <small>ローカル自動保存 / Supabase同期予定</small>
      </div>
    </header>

    <section className="stats">
      <Stat icon={<BarChart3 />} label="全体進捗" value={`${stats.progress}%`} />
      <Stat icon={<Box />} label="必要素材総数" value={stats.required.toLocaleString()} />
      <Stat icon={<CheckCircle2 />} label="所持素材総数" value={stats.owned.toLocaleString()} />
      <Stat icon={<UploadCloud />} label="不足素材総数" value={stats.missing.toLocaleString()} />
      <Stat icon={<Layers />} label="完了 / 未完了" value={`${stats.complete} / ${stats.incomplete}`} />
      <Stat icon={<Users />} label="建築完成率" value={`${stats.progress}%`} />
    </section>

    <section className="panel import-panel">
      <div>
        <h2>CSV・TXTインポート / 差分更新</h2>
        <p>再インポートでは所持数・担当者・コメント・保管場所を維持し、追加・変更・削除素材を表示します。</p>
      </div>
      <textarea value={importText} onChange={(event) => setImportText(event.target.value)} />
      <div className="actions">
        <button onClick={() => importMaterials(false)}>新規インポート</button>
        <button className="primary" onClick={() => importMaterials(true)}>CSV差分更新</button>
        <button onClick={() => navigator.clipboard?.writeText(importText)}>入力をコピー</button>
      </div>
    </section>

    <section className="toolbar">
      <div className="search">
        <Search size={18} />
        <input placeholder="素材名またはItem IDで検索" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <select value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
        <option value="all">すべて</option>
        <option value="missing">不足のみ</option>
        <option value="complete">完了のみ</option>
        <option value="incomplete">未完了</option>
      </select>
      <select value={layer} onChange={(event) => setLayer(event.target.value)}>
        <option value="all">全レイヤー</option>
        {layers.map((currentLayer) => <option key={currentLayer}>{currentLayer}</option>)}
      </select>
      <select value={type} onChange={(event) => setType(event.target.value)}>
        <option value="all">全ブロック種類</option>
        {types.map((currentType) => <option key={currentType}>{currentType}</option>)}
      </select>
      <select value={sortKey} onChange={(event) => setSortKey(event.target.value as SortKey)}>
        <option value="missing">不足数順</option>
        <option value="name">名前順</option>
        <option value="requiredCount">必要数順</option>
        <option value="layer">レイヤー順</option>
      </select>
    </section>

    <section className="materials">
      {visibleMaterials.map((material) => (
        <MaterialCard
          key={material.id}
          material={material}
          onOwnedChange={updateOwned}
          onFieldChange={updateField}
        />
      ))}
    </section>
  </main>;
}

type MaterialCardProps = {
  material: Material;
  onOwnedChange: (id: string, value: number | ((current: number) => number)) => void;
  onFieldChange: (id: string, field: keyof Material, value: string) => void;
};

function MaterialCard({ material, onOwnedChange, onFieldChange }: MaterialCardProps) {
  const missing = getMissingCount(material);
  const progress = getProgressPercent(material);

  return <article className={`material ${material.status ?? ''}`}>
    <div className="material-head">
      <div>
        <span className="badge">Layer {material.layer}</span>
        <span className="badge muted">{material.type}</span>
        {material.status && <span className="badge status">{material.status}</span>}
        <h3>{material.name}</h3>
        <code>{material.itemId}</code>
      </div>
      <strong>{progress}%</strong>
    </div>
    <div className="progress"><span style={{ width: `${progress}%` }} /></div>
    <div className="grid">
      <Metric label="必要" value={material.requiredCount} />
      <Metric label="所持" value={material.ownedCount} />
      <Metric label="不足" value={missing} />
      <Metric label="スタック" value={formatStacks(material.requiredCount, material.stackSize)} />
      <Metric label="シュルカー" value={formatShulkers(material.requiredCount, material.stackSize)} />
    </div>
    <div className="counter">
      <button onClick={() => onOwnedChange(material.id, (value) => value - 64)}>-64</button>
      <button onClick={() => onOwnedChange(material.id, (value) => value - 1)}>-1</button>
      <input type="number" value={material.ownedCount} onChange={(event) => onOwnedChange(material.id, Number(event.target.value))} />
      <button onClick={() => onOwnedChange(material.id, (value) => value + 1)}>+1</button>
      <button onClick={() => onOwnedChange(material.id, (value) => value + 64)}>+64</button>
    </div>
    <div className="collab">
      <input placeholder="担当者" value={material.assignee} onChange={(event) => onFieldChange(material.id, 'assignee', event.target.value)} />
      <input placeholder="倉庫" value={material.storage} onChange={(event) => onFieldChange(material.id, 'storage', event.target.value)} />
      <input placeholder="チェスト番号" value={material.chest} onChange={(event) => onFieldChange(material.id, 'chest', event.target.value)} />
      <input placeholder="コメント / 入手メモ" value={material.comment} onChange={(event) => onFieldChange(material.id, 'comment', event.target.value)} />
    </div>
  </article>;
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="stat">{icon}<span>{label}</span><strong>{value}</strong></div>;
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}
