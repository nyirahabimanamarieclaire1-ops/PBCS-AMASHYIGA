import React, { useState } from 'react';
import { BATTERY_SPECS, BatterySpec } from '../data/pbcsData';
import { AlertTriangle, CheckCircle2, Flame, Scale } from 'lucide-react';

interface BatteryEngineeringLabProps {
  activeSpecId: string;
  onApplySpecToBench: (spec: BatterySpec) => void;
}

const POWER_POINTS = [600, 700, 800, 900, 1000];

export const BatteryEngineeringLab: React.FC<BatteryEngineeringLabProps> = ({
  activeSpecId,
  onApplySpecToBench,
}) => {
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([
    'lfp-51v-5ah',
    'lfp-51v-8ah',
    'lfp-51v-10ah',
  ]);
  const [hoverPower, setHoverPower] = useState<number | null>(null);

  // Unit Economics & Charcoal Displacement Inputs
  const [sessionsPerDay, setSessionsPerDay] = useState<number>(2);
  const [avgSessionMin, setAvgSessionMin] = useState<number>(22);
  const [avgCookingWatts, setAvgCookingWatts] = useState<number>(750);
  const [chargingTariffRwf, setChargingTariffRwf] = useState<number>(212);
  const [swapFeeRwf, setSwapFeeRwf] = useState<number>(450);

  const toggleCompareSpec = (id: string) => {
    setSelectedCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  // Runtime math: (energyWh * usableDoD * 0.92 conversion eff / watts) * 60 min
  const calcRuntimeMin = (spec: BatterySpec, watts: number) => {
    const usable = spec.energyWh * spec.usableDepthOfDischarge * 0.92;
    return (usable / watts) * 60;
  };

  // Economics math
  const sessionEnergyWh = (avgCookingWatts * (avgSessionMin / 60)) / 0.92;
  const dailyEnergyKwh = (sessionEnergyWh * sessionsPerDay) / 1000;
  const recommendedSpec =
    BATTERY_SPECS.find((s) => s.withinWeightTarget && s.energyWh * s.usableDepthOfDischarge * 0.92 >= sessionEnergyWh) ??
    BATTERY_SPECS[2];
  const dailyElectricityCostRwf = dailyEnergyKwh * chargingTariffRwf;
  const monthlySwaps = sessionsPerDay * 30;
  const monthlyCustomerSpendRwf = monthlySwaps * swapFeeRwf;
  const monthlyElectricityOpExRwf = dailyElectricityCostRwf * 30;
  // ~0.75 kg charcoal displaced per typical 20-25 min urban electric cooking session (empirical estimate)
  const monthlyCharcoalDisplacedKg = sessionsPerDay * 0.75 * 30;

  // Chart geometry for SVG Line Chart
  const chartW = 540;
  const chartH = 260;
  const padL = 48;
  const padR = 24;
  const padT = 20;
  const padB = 38;
  const maxY = 100; // max minutes displayed

  const xForPower = (w: number) =>
    padL + ((w - 600) / 400) * (chartW - padL - padR);
  const yForMinutes = (m: number) =>
    chartH - padB - (Math.min(maxY, m) / maxY) * (chartH - padT - padB);

  const lineColors: Record<string, string> = {
    'lfp-51v-5ah': '#0f766e',
    'lfp-51v-8ah': '#2563eb',
    'lfp-51v-10ah': '#0f172a',
    'lfp-51v-20ah': '#d97706',
  };

  // Radar/Spider Chart for pack tradeoff (5 axes)
  const radarSize = 270;
  const cx = radarSize / 2;
  const cy = radarSize / 2;
  const radarRadius = 86;
  const radarAxes = [
    { label: 'WEIGHT (2-5KG)', fn: (s: BatterySpec) => (s.weightKg <= 5 ? Math.max(0.4, 1 - (s.weightKg - 2.5) / 4) : 0.15) },
    { label: 'COOK RUNTIME', fn: (s: BatterySpec) => Math.min(1, s.energyWh / 1024) },
    { label: 'CYCLE LIFE', fn: (s: BatterySpec) => Math.min(1, s.cycleLife / 3000) },
    { label: 'COST TARGET', fn: (s: BatterySpec) => Math.max(0.2, 1 - s.estimatedCostUsd / 360) },
    { label: 'MAX CURRENT', fn: (s: BatterySpec) => Math.min(1, s.maxContinuousDischargeA / 40) },
  ];

  const getPolygonPoints = (spec: BatterySpec) =>
    radarAxes
      .map((axis, i) => {
        const angle = (Math.PI * 2 * i) / radarAxes.length - Math.PI / 2;
        const val = axis.fn(spec);
        const r = radarRadius * val;
        return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
      })
      .join(' ');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wide text-teal-700 mb-1.5">
            Section 5.2 Engineering Validation · 2–5 kg Weight Constraint
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Battery Architecture &amp; Session Energy Lab
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Evaluate LiFePO4 51.2V pack capacities against the 2–5 kg manual swap constraint, inspect continuous runtime curves across 600–1,000W, and model Kigali station unit economics.
          </p>
        </div>
      </div>

      {/* Pack Comparison Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Candidate 51.2V LiFePO4 Pack Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select packs to overlay on the runtime and spider charts, or load one onto the Amashyiga Cooker Bench.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Compare</th>
                <th className="py-3 px-4">Pack Architecture</th>
                <th className="py-3 px-4 text-right">Energy</th>
                <th className="py-3 px-4 text-right">Weight</th>
                <th className="py-3 px-4 text-right">600W Runtime</th>
                <th className="py-3 px-4 text-right">1,000W Runtime</th>
                <th className="py-3 px-4 text-right">Est. Cost</th>
                <th className="py-3 px-4">Target Check</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {BATTERY_SPECS.map((spec) => {
                const isSelected = selectedCompareIds.includes(spec.id);
                const isBenchActive = activeSpecId === spec.id;
                return (
                  <tr key={spec.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleCompareSpec(spec.id)}
                        aria-label={`Compare ${spec.label}`}
                        className="w-4 h-4 accent-teal-700 rounded cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{spec.label}</div>
                      <div className="text-xs text-slate-500">{spec.cellConfig}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      {spec.energyWh} Wh
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {spec.weightKg.toFixed(1)} kg
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {calcRuntimeMin(spec, 600).toFixed(1)} min
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {calcRuntimeMin(spec, 1000).toFixed(1)} min
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      ${spec.estimatedCostUsd}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {spec.withinWeightTarget ? (
                        <span className="inline-flex items-center gap-1 font-medium text-teal-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                          Fits 2–5 kg
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          Overweight (&gt;5 kg)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onApplySpecToBench(spec)}
                        disabled={isBenchActive}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          isBenchActive
                            ? 'bg-slate-100 text-slate-500 cursor-default'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        {isBenchActive ? 'Active on Bench' : 'Load on Bench'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts Grid: Runtime vs Power Curve + Spider Tradeoff Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Continuous Runtime Curve */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Usable Cooking Runtime vs. Power Draw
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Includes 88–90% usable DoD and 92% DC-to-element conversion efficiency
              </p>
            </div>
            {hoverPower && (
              <div className="text-xs font-mono bg-slate-900 text-white px-2.5 py-1 rounded">
                Probe: {hoverPower}W
              </div>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto cursor-crosshair"
              onMouseLeave={() => setHoverPower(null)}
            >
              {/* Y gridlines */}
              {[0, 20, 40, 60, 80, 100].map((min) => (
                <g key={min}>
                  <line
                    x1={padL}
                    y1={yForMinutes(min)}
                    x2={chartW - padR}
                    y2={yForMinutes(min)}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={yForMinutes(min) + 4}
                    textAnchor="end"
                    fill="#64748b"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {min}m
                  </text>
                </g>
              ))}

              {/* X ticks */}
              {POWER_POINTS.map((w) => (
                <g key={w}>
                  <line
                    x1={xForPower(w)}
                    y1={padT}
                    x2={xForPower(w)}
                    y2={chartH - padB}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                  />
                  <text
                    x={xForPower(w)}
                    y={chartH - padB + 16}
                    textAnchor="middle"
                    fill="#64748b"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {w}W
                  </text>
                </g>
              ))}

              {/* Hover crosshair */}
              {hoverPower && (
                <line
                  x1={xForPower(hoverPower)}
                  y1={padT}
                  x2={xForPower(hoverPower)}
                  y2={chartH - padB}
                  stroke="#94a3b8"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
              )}

              {/* Lines per selected spec */}
              {BATTERY_SPECS.filter((s) => selectedCompareIds.includes(s.id)).map((spec) => {
                const points = POWER_POINTS.map(
                  (w) => `${xForPower(w)},${yForMinutes(calcRuntimeMin(spec, w))}`
                ).join(' ');
                const color = lineColors[spec.id] ?? '#0f766e';
                return (
                  <g key={spec.id}>
                    <polyline
                      fill="none"
                      stroke={color}
                      strokeWidth="2.5"
                      strokeDasharray={spec.withinWeightTarget ? undefined : '5 4'}
                      points={points}
                    />
                    {POWER_POINTS.map((w) => {
                      const mins = calcRuntimeMin(spec, w);
                      return (
                        <circle
                          key={w}
                          cx={xForPower(w)}
                          cy={yForMinutes(mins)}
                          r={hoverPower === w ? 5 : 3.5}
                          fill={color}
                          onMouseEnter={() => setHoverPower(w)}
                        />
                      );
                    })}
                  </g>
                );
              })}

              {/* Interactive vertical probe zones */}
              {POWER_POINTS.map((w) => (
                <rect
                  key={`zone-${w}`}
                  x={xForPower(w) - 35}
                  y={padT}
                  width={70}
                  height={chartH - padT - padB}
                  fill="transparent"
                  onMouseEnter={() => setHoverPower(w)}
                />
              ))}
            </svg>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-slate-100 text-xs">
            {BATTERY_SPECS.filter((s) => selectedCompareIds.includes(s.id)).map((spec) => (
              <div key={spec.id} className="flex items-center gap-2 font-mono">
                <span
                  className="inline-block w-4 h-0.5"
                  style={{ backgroundColor: lineColors[spec.id] }}
                />
                <span className="text-slate-700">
                  {spec.energyWh}Wh ({spec.weightKg}kg)
                  {hoverPower ? `: ${calcRuntimeMin(spec, hoverPower).toFixed(1)} min` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Spider / Radar Parameter Calibration */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Multi-Axis Pack Tradeoff Profile
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Balancing Kigali portability (2–5 kg) against cooking duration &amp; unit cost
            </p>
          </div>

          <div className="flex items-center justify-center my-2">
            <svg viewBox={`0 0 ${radarSize} ${radarSize}`} className="w-full max-w-[270px] h-auto">
              {/* Concentric pentagons */}
              {[0.25, 0.5, 0.75, 1].map((scale) => {
                const ringPoints = radarAxes
                  .map((_, i) => {
                    const angle = (Math.PI * 2 * i) / radarAxes.length - Math.PI / 2;
                    const r = radarRadius * scale;
                    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={scale}
                    points={ringPoints}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Radial axis lines & labels */}
              {radarAxes.map((axis, i) => {
                const angle = (Math.PI * 2 * i) / radarAxes.length - Math.PI / 2;
                const x2 = cx + radarRadius * Math.cos(angle);
                const y2 = cy + radarRadius * Math.sin(angle);
                const lx = cx + (radarRadius + 24) * Math.cos(angle);
                const ly = cy + (radarRadius + 20) * Math.sin(angle);
                return (
                  <g key={axis.label}>
                    <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#cbd5e1" strokeWidth="1" />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#475569"
                      fontSize="8"
                      fontFamily="monospace"
                    >
                      {axis.label}
                    </text>
                  </g>
                );
              })}

              {/* Selected battery polygons */}
              {BATTERY_SPECS.filter((s) => selectedCompareIds.includes(s.id)).map((spec) => {
                const color = lineColors[spec.id] ?? '#0f766e';
                return (
                  <polygon
                    key={spec.id}
                    points={getPolygonPoints(spec)}
                    fill={color}
                    fillOpacity="0.14"
                    stroke={color}
                    strokeWidth="2"
                  />
                );
              })}
            </svg>
          </div>

          <p className="text-xs text-slate-600 border-t border-slate-100 pt-3 leading-relaxed">
            <strong>Engineering takeaway:</strong> The 256Wh starter pack validates the 2.8 kg form factor, while 410–512Wh packs stay under 5 kg and cover standard 20–35 min Kigali meals.
          </p>
        </div>
      </div>

      {/* Kigali Pilot Unit Economics & Charcoal Displacement Calculator */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Household Energy Budget &amp; Charcoal Displacement Model
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust daily cooking parameters to size the recommended pack and station margin in RWF
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-teal-800">
            <Scale className="w-4 h-4" />
            Recommended Pack: {recommendedSpec.energyWh}Wh ({recommendedSpec.weightKg}kg)
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Controls */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Cooking Sessions / Day</span>
                <span className="font-mono font-bold">{sessionsPerDay}</span>
              </div>
              <input
                type="range"
                min={1}
                max={4}
                step={1}
                value={sessionsPerDay}
                onChange={(e) => setSessionsPerDay(Number(e.target.value))}
                className="w-full accent-teal-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Avg Session Duration</span>
                <span className="font-mono font-bold">{avgSessionMin} min</span>
              </div>
              <input
                type="range"
                min={10}
                max={45}
                step={2}
                value={avgSessionMin}
                onChange={(e) => setAvgSessionMin(Number(e.target.value))}
                className="w-full accent-teal-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Average Power Draw</span>
                <span className="font-mono font-bold">{avgCookingWatts} W</span>
              </div>
              <input
                type="range"
                min={600}
                max={1000}
                step={50}
                value={avgCookingWatts}
                onChange={(e) => setAvgCookingWatts(Number(e.target.value))}
                className="w-full accent-teal-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Swap Fee (RWF)</span>
                <span className="font-mono font-bold">{swapFeeRwf} RWF</span>
              </div>
              <input
                type="range"
                min={250}
                max={800}
                step={25}
                value={swapFeeRwf}
                onChange={(e) => setSwapFeeRwf(Number(e.target.value))}
                className="w-full accent-teal-700"
              />
            </div>

            <div className="sm:col-span-2 flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-600">Station Electricity Source Tariff</span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setChargingTariffRwf(212)}
                  className={`px-2.5 py-1 rounded-md font-mono transition-colors ${
                    chargingTariffRwf === 212 ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600'
                  }`}
                >
                  REG Grid (212 RWF)
                </button>
                <button
                  type="button"
                  onClick={() => setChargingTariffRwf(145)}
                  className={`px-2.5 py-1 rounded-md font-mono transition-colors ${
                    chargingTariffRwf === 145 ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600'
                  }`}
                >
                  Solar Hybrid (145 RWF)
                </button>
              </div>
            </div>
          </div>

          {/* Calculated Outputs */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-3 font-mono tabular-nums">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div className="text-[11px] font-sans text-slate-500">Energy / Session</div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                {sessionEnergyWh.toFixed(0)} <span className="text-xs font-normal text-slate-500">Wh</span>
              </div>
              <div className="text-[11px] font-sans text-slate-500 mt-1">
                {dailyEnergyKwh.toFixed(2)} kWh/day total
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div className="text-[11px] font-sans text-slate-500">Monthly Swaps</div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                {monthlySwaps} <span className="text-xs font-normal text-slate-500">swaps</span>
              </div>
              <div className="text-[11px] font-sans text-slate-500 mt-1">
                {monthlyCustomerSpendRwf.toLocaleString()} RWF/mo spend
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div className="text-[11px] font-sans text-slate-500">Station Gross Margin</div>
              <div className="text-xl font-bold text-teal-700 mt-1">
                {(monthlyCustomerSpendRwf - monthlyElectricityOpExRwf).toLocaleString()}{' '}
                <span className="text-xs font-normal text-slate-500">RWF</span>
              </div>
              <div className="text-[11px] font-sans text-slate-500 mt-1">
                Power cost: {monthlyElectricityOpExRwf.toFixed(0)} RWF/mo
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div className="text-[11px] font-sans text-slate-500 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-600" />
                Charcoal Displaced
              </div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                {monthlyCharcoalDisplacedKg.toFixed(1)} <span className="text-xs font-normal text-slate-500">kg/mo</span>
              </div>
              <div className="text-[11px] font-sans text-slate-500 mt-1">
                Per active household
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
