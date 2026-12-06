import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Info } from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import { DEMO_BASELINE_FOREST_HA } from '../data/uzbekistanDemoData';

export const AnalyticsPage: React.FC = () => {
  const { filteredIncidents, mode, region, t } = useForestGuard();

  // Deduplicate by incident ID to avoid double-counting overlapping annual loss polygons
  const uniqueIncidents = useMemo(() => {
    const seen = new Set<string>();
    return filteredIncidents.filter(({ feature }) => {
      if (seen.has(feature.properties.id)) return false;
      seen.add(feature.properties.id);
      return true;
    });
  }, [filteredIncidents]);

  // 1. Annual Forest Loss (only where annual_date_supported is true)
  const annualStats = useMemo(() => {
    const years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
    const supported = uniqueIncidents.filter(
      (i) => i.feature.properties.annual_date_supported && i.feature.properties.loss_year !== null
    );
    const totalPeriodHa = uniqueIncidents.reduce(
      (acc, i) => acc + (i.feature.properties.area_ha ?? 0),
      0
    );
    return {
      hasAnnual: supported.length > 0,
      totalPeriodHa: Number(totalPeriodHa.toFixed(2)),
      rows: years.map((yr) => ({
        year: String(yr),
        areaHa: Number(
          supported
            .filter((i) => i.feature.properties.loss_year === yr)
            .reduce((acc, i) => acc + (i.feature.properties.area_ha ?? 0), 0)
            .toFixed(2)
        ),
      })),
    };
  }, [uniqueIncidents]);

  // 2. Forest Cover Comparison (2018 vs 2025)
  const forestCoverComparison = useMemo(() => {
    if (mode !== 'demo') return null;
    const base2018 =
      region === 'all'
        ? DEMO_BASELINE_FOREST_HA.bostanlyk + DEMO_BASELINE_FOREST_HA.zaamin
        : DEMO_BASELINE_FOREST_HA[region];
    const lossHa = annualStats.totalPeriodHa;
    return [
      { label: '2018 Baseline (Demo)', ha: base2018 },
      { label: '2025 Estimated (Demo)', ha: Number((base2018 - lossHa).toFixed(2)) },
    ];
  }, [mode, region, annualStats.totalPeriodHa]);

  // 3. District Distribution
  const districtData = useMemo(() => {
    const map = new Map<string, { district: string; count: number; areaHa: number }>();
    uniqueIncidents.forEach(({ feature }) => {
      const d = feature.properties.district;
      const cur = map.get(d) || { district: d, count: 0, areaHa: 0 };
      cur.count += 1;
      cur.areaHa = Number((cur.areaHa + (feature.properties.area_ha ?? 0)).toFixed(2));
      map.set(d, cur);
    });
    return Array.from(map.values());
  }, [uniqueIncidents]);

  // 4. Probable Causes
  const causesData = useMemo(() => {
    const map = new Map<string, { cause: string; count: number; areaHa: number }>();
    uniqueIncidents.forEach(({ feature }) => {
      const c = t.causes[feature.properties.presumed_cause];
      const cur = map.get(c) || { cause: c, count: 0, areaHa: 0 };
      cur.count += 1;
      cur.areaHa = Number((cur.areaHa + (feature.properties.area_ha ?? 0)).toFixed(2));
      map.set(c, cur);
    });
    return Array.from(map.values());
  }, [uniqueIncidents, t.causes]);

  // 5. Priority Distribution
  const priorityData = useMemo(() => {
    const buckets = [
      { name: 'High (75–100)', count: 0, color: '#DC2626' },
      { name: 'Medium (50–74)', count: 0, color: '#F59E0B' },
      { name: 'Low (0–49)', count: 0, color: '#22C55E' },
      { name: 'Incomplete', count: 0, color: '#94A3B8' },
    ];
    uniqueIncidents.forEach(({ priority }) => {
      if (priority.category === 'high') buckets[0].count++;
      else if (priority.category === 'medium') buckets[1].count++;
      else if (priority.category === 'low') buckets[2].count++;
      else buckets[3].count++;
    });
    return buckets;
  }, [uniqueIncidents]);

  // 6. Loss by Area Category
  const sizeCategories = useMemo(() => {
    const cats = [
      { category: '0.1–1 ha', count: 0, areaHa: 0 },
      { category: '1–5 ha', count: 0, areaHa: 0 },
      { category: '5–10 ha', count: 0, areaHa: 0 },
      { category: '>10 ha', count: 0, areaHa: 0 },
    ];
    uniqueIncidents.forEach(({ feature }) => {
      const ha = feature.properties.area_ha;
      if (ha === null) return;
      const idx = ha < 1 ? 0 : ha < 5 ? 1 : ha < 10 ? 2 : 3;
      cats[idx].count++;
      cats[idx].areaHa = Number((cats[idx].areaHa + ha).toFixed(2));
    });
    return cats;
  }, [uniqueIncidents]);

  // 7. Inspection Outcomes
  const inspectionOutcomes = useMemo(() => {
    const map = new Map<string, number>();
    uniqueIncidents.forEach(({ feature }) => {
      const label = t.statuses[feature.properties.inspection_status];
      map.set(label, (map.get(label) || 0) + 1);
    });
    return Array.from(map.entries()).map(([status, count]) => ({ status, count }));
  }, [uniqueIncidents, t.statuses]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#17251D] dark:text-white">
            {t.nav.analytics}
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            All metrics computed dynamically from {uniqueIncidents.length} deduplicated incident
            polygon(s)
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
          <Info className="h-4 w-4 text-[#287A4B]" />
          <span>Total period candidate loss: </span>
          <strong className="font-mono tabular-nums text-[#17251D] dark:text-white">
            {annualStats.totalPeriodHa} ha
          </strong>
        </div>
      </div>

      {uniqueIncidents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-[#121D17]">
          No incident data available in the active filter. Import a GeoJSON dataset or switch to
          Demo Mode.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* 1. Annual Forest Loss */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
            <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
              Annual Forest Loss (hectares)
            </h2>
            <p className="mb-3 text-xs text-[#64748B]">
              {annualStats.hasAnnual
                ? 'Calculated only from incidents with intermediate annual dates'
                : `Annual loss dates unavailable — Total 2018–2025 period loss: ${annualStats.totalPeriodHa} ha`}
            </p>
            {annualStats.hasAnnual ? (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={annualStats.rows}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} unit=" ha" />
                    <Tooltip formatter={(v) => [`${v ?? 0} ha`, 'Loss']} />
                    <Bar dataKey="areaHa" fill="#287A4B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-60 items-center justify-center rounded-lg bg-[#F5F7F6] text-xs text-slate-600 dark:bg-[#192820] dark:text-slate-300">
                Total Period Loss Only: {annualStats.totalPeriodHa} ha
              </div>
            )}
          </div>

          {/* 2. Forest Cover Comparison */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
            <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
              Baseline Forest Cover Comparison (2018 vs. 2025)
            </h2>
            <p className="mb-3 text-xs text-[#64748B]">
              Total canopy area vs. remaining canopy after detected loss
            </p>
            {!forestCoverComparison ? (
              <div className="flex h-60 items-center justify-center rounded-lg bg-[#F5F7F6] p-4 text-center text-xs text-slate-500 dark:bg-[#192820]">
                {t.notAvailable} — Import baseline 2018/2025 forest cover GeoTIFF statistics in
                Settings.
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={forestCoverComparison}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(v) => [
                        `${Number(v ?? 0).toLocaleString()} ha`,
                        'Canopy',
                      ]}
                    />
                    <Bar dataKey="ha" fill="#163D2B" radius={[4, 4, 0, 0]} barSize={64} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 3. Incident Distribution by District */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
            <h2 className="mb-3 text-sm font-semibold text-[#17251D] dark:text-white">
              Incident Distribution by District
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={districtData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="district" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} unit=" ha" />
                  <Tooltip />
                  <Bar dataKey="areaHa" name="Affected ha" fill="#287A4B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. Probable Causes */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
            <h2 className="mb-3 text-sm font-semibold text-[#17251D] dark:text-white">
              Probable Causes Breakdown (Hectares)
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={causesData} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis type="number" tick={{ fontSize: 11 }} unit=" ha" />
                  <YAxis type="category" dataKey="cause" width={140} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="areaHa" fill="#D97706" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 5. Priority Distribution */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
            <h2 className="mb-3 text-sm font-semibold text-[#17251D] dark:text-white">
              Inspection Priority Distribution
            </h2>
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={priorityData}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={72}
                    >
                      {priorityData.map((b) => (
                        <Cell key={b.name} fill={b.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 text-xs">
                {priorityData.map((b) => (
                  <div key={b.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-xs"
                        style={{ backgroundColor: b.color }}
                      />
                      {b.name}
                    </span>
                    <span className="font-mono font-semibold tabular-nums">{b.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 6. Loss by Area Category & 7. Inspection Outcomes */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
            <h2 className="mb-3 text-sm font-semibold text-[#17251D] dark:text-white">
              Patch Size Categories &amp; Inspection Outcomes
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2 text-xs">
                <div className="font-medium text-slate-500">By Patch Area</div>
                {sizeCategories.map((c) => (
                  <div
                    key={c.category}
                    className="flex justify-between rounded bg-[#F5F7F6] px-2.5 py-1.5 dark:bg-[#192820]"
                  >
                    <span>{c.category}</span>
                    <span className="font-mono tabular-nums">
                      {c.count} ({c.areaHa} ha)
                    </span>
                  </div>
                ))}
              </div>
              <div className="space-y-2 text-xs">
                <div className="font-medium text-slate-500">By Inspection Status</div>
                {inspectionOutcomes.map((o) => (
                  <div
                    key={o.status}
                    className="flex justify-between rounded bg-[#F5F7F6] px-2.5 py-1.5 dark:bg-[#192820]"
                  >
                    <span>{o.status}</span>
                    <span className="font-mono font-semibold tabular-nums">{o.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
