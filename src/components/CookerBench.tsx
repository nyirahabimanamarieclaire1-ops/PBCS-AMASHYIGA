import React, { useState } from 'react';
import {
  BatterySpec,
  COOKING_PRESETS,
  COOKWARE_TYPES,
  CookingPreset,
  CookwareType,
} from '../data/pbcsData';
import {
  AlertTriangle,
  ArrowRight,
  BatteryCharging,
  Flame,
  Lock,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  Zap,
} from 'lucide-react';

export interface ActiveBatteryState {
  batteryId: string;
  spec: BatterySpec;
  socPercent: number;
  cellTempC: number;
  lockedInCooker: boolean;
  cycleCount: number;
}

export interface CookerTelemetry {
  isCooking: boolean;
  powerWatts: number;
  plateTempC: number;
  foodTempC: number;
  elapsedMinutes: number;
  energyConsumedWh: number;
  faultState: string | null;
  contactorClosed: boolean;
  fuseIntact: boolean;
  bmsNominal: boolean;
  thermalCutoffTripped: boolean;
}

interface CookerBenchProps {
  battery: ActiveBatteryState;
  allSpecs: BatterySpec[];
  telemetry: CookerTelemetry;
  selectedPreset: CookingPreset;
  selectedCookware: CookwareType;
  simSpeed: 1 | 10 | 30;
  onSelectPreset: (preset: CookingPreset) => void;
  onSelectCookware: (cookware: CookwareType) => void;
  onSelectSpec: (spec: BatterySpec) => void;
  onChangeWatts: (watts: number) => void;
  onChangeSimSpeed: (speed: 1 | 10 | 30) => void;
  onToggleCooking: () => void;
  onResetSession: () => void;
  onToggleBatteryLock: () => void;
  onInjectFault: (faultType: 'overtemp' | 'overcurrent' | 'celltemp') => void;
  onClearFault: () => void;
  onOpenSwapModal: () => void;
}

const MECHANICAL_LAYERS = [
  { step: '01', name: 'Cooking Plate', detail: 'Round heat-resistant ceramic-steel surface for flat & curved pots' },
  { step: '02', name: 'Resistance Element', detail: '600–1,000W nichrome resistance coil with fast thermal response' },
  { step: '03', name: 'Thermal Insulation', detail: 'High-density mineral barrier limiting downward conductive heat' },
  { step: '04', name: 'Reflective Heat Shield', detail: 'Standoff air gap & aluminum baffle protecting lower electronics' },
  { step: '05', name: 'Electronics Compartment', detail: 'Power controller, DC contactor, and independent thermal cutoff' },
  { step: '06', name: 'Battery Receiver Bay', detail: 'Side-loading blind-mate slot with recessed IP-protected terminals' },
  { step: '07', name: 'Mechanical Interlock', detail: 'Electrical contactor opens before latch permits battery slide-out' },
  { step: '08', name: 'Square Outer Housing', detail: 'Serviceable aluminum/composite chassis built for Kigali repairability' },
  { step: '09', name: 'Ventilation Channels', detail: 'Passive & assisted airflow keeping LiFePO4 cells below 45°C' },
];

export const CookerBench: React.FC<CookerBenchProps> = ({
  battery,
  allSpecs,
  telemetry,
  selectedPreset,
  selectedCookware,
  simSpeed,
  onSelectPreset,
  onSelectCookware,
  onSelectSpec,
  onChangeWatts,
  onChangeSimSpeed,
  onToggleCooking,
  onResetSession,
  onToggleBatteryLock,
  onInjectFault,
  onClearFault,
  onOpenSwapModal,
}) => {
  const [imageError, setImageError] = useState(false);
  const [hardwareView, setHardwareView] = useState<'external' | 'cutaway'>('external');

  const usableWhRemaining =
    battery.spec.energyWh * battery.spec.usableDepthOfDischarge * (Math.max(0, battery.socPercent - 8) / 100);
  const currentAmps =
    telemetry.contactorClosed && telemetry.isCooking
      ? telemetry.powerWatts / battery.spec.nominalVoltage
      : 0;
  const estMinutesRemaining =
    telemetry.powerWatts > 0 ? Math.max(0, (usableWhRemaining / telemetry.powerWatts) * 60) : 0;

  const thermalDelta = telemetry.plateTempC - battery.cellTempC;
  const plateGlowOpacity = Math.min(1, Math.max(0, (telemetry.plateTempC - 45) / 200));
  const isBoiling = telemetry.foodTempC >= 96;
  const batteryDepleted = battery.socPercent <= 10;

  const progressRatio = Math.min(1, telemetry.foodTempC / 100);

  return (
    <div className="space-y-8">
      {/* Intro summary header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wide text-teal-700 mb-1.5">
            Hardware &amp; Electrical Prototype Bench · Kigali Pilot Specification
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            PBCS Cooker (Amashyiga) Interactive Simulator
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Test electric resistance cooking loads (600–1,000W), verify thermal isolation between the heating plate and the removable LiFePO4 battery, and validate safety interlocks before battery swap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            {([1, 10, 30] as const).map((speed) => (
              <button
                key={speed}
                type="button"
                onClick={() => onChangeSimSpeed(speed)}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  simSpeed === speed
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {speed}x Sim
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenSwapModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0"
          >
            <BatteryCharging className="w-4 h-4" />
            Swap Battery at Station
          </button>
        </div>
      </div>

      {/* Main 2-column engineering bench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Control Column */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            {/* Battery Pack Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="battery-pack-select" className="text-xs font-semibold text-slate-700">
                  Removable Battery Pack
                </label>
                <span className="text-xs font-mono text-slate-500">
                  {battery.spec.weightKg.toFixed(1)} kg · {battery.spec.cellConfig}
                </span>
              </div>
              <select
                id="battery-pack-select"
                value={battery.spec.id}
                onChange={(e) => {
                  const found = allSpecs.find((s) => s.id === e.target.value);
                  if (found) onSelectSpec(found);
                }}
                disabled={telemetry.isCooking}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:bg-slate-100 disabled:text-slate-500"
              >
                {allSpecs.map((spec) => (
                  <option key={spec.id} value={spec.id}>
                    {spec.label} — {spec.weightKg} kg
                  </option>
                ))}
              </select>
              {!battery.spec.withinWeightTarget && (
                <p className="mt-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Engineering Note: At {battery.spec.weightKg} kg, this 1,024Wh pack exceeds the 2–5 kg manual swap target. Use 256–512Wh packs for single-hand Kigali swaps.
                </p>
              )}
            </div>

            {/* Cooking Preset & Cookware */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="preset-select" className="block text-xs font-semibold text-slate-700 mb-2">
                  Cooking Workload
                </label>
                <select
                  id="preset-select"
                  value={selectedPreset.id}
                  onChange={(e) => {
                    const found = COOKING_PRESETS.find((p) => p.id === e.target.value);
                    if (found) onSelectPreset(found);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {COOKING_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cookware-select" className="block text-xs font-semibold text-slate-700 mb-2">
                  Cookware Compatibility
                </label>
                <select
                  id="cookware-select"
                  value={selectedCookware.id}
                  onChange={(e) => {
                    const found = COOKWARE_TYPES.find((c) => c.id === e.target.value);
                    if (found) onSelectCookware(found);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {COOKWARE_TYPES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({Math.round(c.thermalEfficiency * 100)}% eff.)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              {selectedPreset.description} {selectedCookware.notes}
            </p>

            {/* Power Slider */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="power-slider" className="text-xs font-semibold text-slate-700">
                  Resistance Power Controller
                </label>
                <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                  {telemetry.powerWatts} <span className="text-xs font-normal text-slate-500">W</span>
                </span>
              </div>
              <input
                id="power-slider"
                type="range"
                min={600}
                max={1000}
                step={50}
                value={telemetry.powerWatts}
                onChange={(e) => onChangeWatts(Number(e.target.value))}
                className="w-full accent-teal-700 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>600W Simmer</span>
                <span>800W Medium</span>
                <span>1,000W Peak</span>
              </div>
            </div>

            {/* Safety & Fault Injection Test Controls */}
            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold text-slate-700">
                  Safety Protection Verification (IEC 60335 / 62133-2)
                </span>
                {telemetry.faultState && (
                  <button
                    type="button"
                    onClick={onClearFault}
                    className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap shrink-0"
                  >
                    Clear Fault
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onInjectFault('overtemp')}
                  className="px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-rose-50 hover:text-rose-800 hover:border-rose-200 transition-colors whitespace-nowrap truncate"
                >
                  Heater Overtemp
                </button>
                <button
                  type="button"
                  onClick={() => onInjectFault('overcurrent')}
                  className="px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-rose-50 hover:text-rose-800 hover:border-rose-200 transition-colors whitespace-nowrap truncate"
                >
                  Short / Overcurrent
                </button>
                <button
                  type="button"
                  onClick={() => onInjectFault('celltemp')}
                  className="px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-rose-50 hover:text-rose-800 hover:border-rose-200 transition-colors whitespace-nowrap truncate"
                >
                  Cell &gt;55°C
                </button>
              </div>
            </div>
          </div>

          {/* Primary Action Bar */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onToggleCooking}
                disabled={!battery.lockedInCooker || batteryDepleted || Boolean(telemetry.faultState)}
                className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  telemetry.isCooking
                    ? 'bg-amber-600 text-white hover:bg-amber-700'
                    : 'bg-teal-700 text-white hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed'
                }`}
              >
                {telemetry.isCooking ? (
                  <>
                    <Pause className="w-4 h-4" />
                    Pause Heating
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Start Cooking
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleBatteryLock}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
                title="Mechanical interlock disconnects DC contactor before pack removal"
              >
                {battery.lockedInCooker ? (
                  <>
                    <Unlock className="w-3.5 h-3.5" />
                    Eject Battery
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    Insert &amp; Lock
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onResetSession}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            {batteryDepleted && (
              <div className="flex items-center justify-between gap-3 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-900">
                <span>Battery at {battery.socPercent.toFixed(0)}% cutoff. Exchange for a charged pack.</span>
                <button
                  type="button"
                  onClick={onOpenSwapModal}
                  className="font-semibold text-amber-950 underline whitespace-nowrap shrink-0"
                >
                  Exchange Now
                </button>
              </div>
            )}

            {telemetry.faultState && (
              <div className="flex items-start gap-2.5 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2.5 text-xs text-rose-900">
                <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Automatic Shutdown Engaged: </span>
                  {telemetry.faultState}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Live Hardware & Telemetry Stage */}
        <div className="lg:col-span-7 bg-slate-900 text-slate-100 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-6 border border-slate-800">
          {/* Top Instrument Status Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <p className="text-xs font-mono text-slate-400">
                UNIT ID: AMASHYIGA-PROTO-01 · PACK: {battery.batteryId}
              </p>
              <div className="flex items-center gap-3 mt-1">
                <span
                  className={`text-sm font-semibold ${
                    telemetry.faultState
                      ? 'text-rose-400'
                      : telemetry.isCooking
                      ? 'text-amber-400'
                      : battery.lockedInCooker
                      ? 'text-teal-400'
                      : 'text-slate-400'
                  }`}
                >
                  {telemetry.faultState
                    ? '✖ Protection Tripped'
                    : telemetry.isCooking
                    ? '● Heating Active'
                    : battery.lockedInCooker
                    ? '● Ready · Interlock Locked'
                    : '○ Battery Ejected · Contactor Open'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-6 font-mono tabular-nums">
              <div>
                <div className="text-[11px] text-slate-400">ELAPSED</div>
                <div className="text-lg font-semibold text-white">
                  {telemetry.elapsedMinutes.toFixed(1)} <span className="text-xs text-slate-400">min</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">REMAINING</div>
                <div className="text-lg font-semibold text-teal-400">
                  {estMinutesRemaining.toFixed(1)} <span className="text-xs text-slate-400">min</span>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive SVG Hardware Visualization: External Bench OR Internal Cutaway Structure */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-7 flex flex-col bg-slate-950/60 border border-slate-800 rounded-xl p-4 gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-slate-400">
                  {hardwareView === 'external' ? 'AMASHYIGA HARDWARE BENCH' : 'AMASHYIGA INTERNAL STRUCTURE'}
                </span>
                <div className="flex items-center gap-1 p-0.5 bg-slate-900 border border-slate-800 rounded-md text-[11px]">
                  <button
                    type="button"
                    onClick={() => setHardwareView('external')}
                    className={`px-2 py-0.5 rounded font-medium transition-colors ${
                      hardwareView === 'external' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    External
                  </button>
                  <button
                    type="button"
                    onClick={() => setHardwareView('cutaway')}
                    className={`px-2 py-0.5 rounded font-medium transition-colors ${
                      hardwareView === 'cutaway' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Internal Cutaway
                  </button>
                </div>
              </div>

              {hardwareView === 'cutaway' ? (
                <div className="space-y-1.5 font-mono text-[11px] py-1">
                  {[
                    { name: 'NORMAL COOKING POT · FOOD / WATER', val: `${telemetry.foodTempC.toFixed(0)}°C`, cls: 'bg-slate-800/80 border-slate-600 text-slate-100' },
                    { name: 'COOKING SURFACE (ROUND PLATE)', val: `${telemetry.plateTempC.toFixed(0)}°C`, cls: telemetry.plateTempC > 85 ? 'bg-amber-950/80 border-amber-600 text-amber-200' : 'bg-slate-800/80 border-slate-700 text-slate-200' },
                    { name: 'HEATING ELEMENT (ELECTRIC RESISTANCE)', val: telemetry.isCooking ? `${telemetry.powerWatts}W` : 'IDLE', cls: telemetry.isCooking ? 'bg-orange-950/80 border-orange-500 text-orange-200' : 'bg-slate-900 border-slate-800 text-slate-300' },
                    { name: 'TEMPERATURE SENSOR (CUTOFF LOOP)', val: telemetry.thermalCutoffTripped ? 'TRIPPED' : 'NOMINAL', cls: telemetry.thermalCutoffTripped ? 'bg-rose-950/80 border-rose-500 text-rose-200' : 'bg-slate-900 border-slate-800 text-slate-300' },
                    { name: 'INSULATION LAYER (HEAT SHIELD)', val: `Δ${thermalDelta.toFixed(0)}°C`, cls: 'bg-teal-950/60 border-teal-800 text-teal-200' },
                    { name: 'POWER CONTROL (DC CONTACTOR + PWM)', val: telemetry.contactorClosed ? 'CLOSED' : 'OPEN', cls: 'bg-slate-900 border-slate-800 text-slate-300' },
                    { name: 'BATTERY CONNECTOR (LOCKING INTERLOCK)', val: battery.lockedInCooker ? 'LOCKED' : 'EJECTED', cls: 'bg-slate-900 border-slate-800 text-slate-300' },
                    { name: 'PROTECTIVE HOUSING (SQUARE CHASSIS)', val: `${battery.cellTempC.toFixed(1)}°C BAY`, cls: 'bg-slate-950 border-slate-700 text-slate-200' },
                  ].map((layer) => (
                    <div
                      key={layer.name}
                      className={`border rounded px-3 py-1.5 flex items-center justify-between ${layer.cls}`}
                    >
                      <span className="truncate">{layer.name}</span>
                      <span className="font-bold ml-2 shrink-0">{layer.val}</span>
                    </div>
                  ))}
                </div>
              ) : (
              <svg
                viewBox="0 0 420 270"
                className="w-full max-w-[400px] h-auto mx-auto"
                role="img"
                aria-label="Interactive Amashyiga square cooker with round heating plate and removable battery"
              >
                <defs>
                  <radialGradient id="plateGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fb923c" stopOpacity={plateGlowOpacity * 0.95} />
                    <stop offset="65%" stopColor="#ea580c" stopOpacity={plateGlowOpacity * 0.65} />
                    <stop offset="100%" stopColor="#1e293b" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Workbench shadow */}
                <rect x="24" y="216" width="275" height="18" rx="6" fill="#020617" opacity="0.65" />

                {/* Square Amashyiga Chassis */}
                <rect
                  x="28"
                  y="72"
                  width="248"
                  height="148"
                  rx="12"
                  fill="#1e293b"
                  stroke="#334155"
                  strokeWidth="2"
                />

                {/* Top deck surface */}
                <path
                  d="M40 72 L264 72 L276 96 L28 96 Z"
                  fill="#334155"
                />

                {/* Round Electric Resistance Plate */}
                <ellipse cx="152" cy="82" rx="76" ry="20" fill="#0f172a" stroke="#64748b" strokeWidth="2.5" />
                <ellipse cx="152" cy="82" rx="64" ry="15" fill="#1e293b" />
                {/* Resistance glow proportional to plate temperature */}
                <ellipse cx="152" cy="82" rx="60" ry="14" fill="url(#plateGlow)" />
                {/* Concentric coil rings */}
                <ellipse
                  cx="152"
                  cy="82"
                  rx="44"
                  ry="10"
                  fill="none"
                  stroke={telemetry.plateTempC > 90 ? '#f97316' : '#475569'}
                  strokeWidth="1.5"
                  opacity={0.85}
                />
                <ellipse
                  cx="152"
                  cy="82"
                  rx="24"
                  ry="5.5"
                  fill="none"
                  stroke={telemetry.plateTempC > 120 ? '#fdba74' : '#475569'}
                  strokeWidth="1.5"
                  opacity={0.85}
                />

                {/* Cookware Pot on top */}
                {selectedCookware.id === 'traditional-pot' ? (
                  <g>
                    {/* Traditional rounded Rwandan cooking pot */}
                    <path
                      d="M104 42 Q94 64 114 78 L190 78 Q210 64 200 42 Z"
                      fill="#475569"
                      stroke="#94a3b8"
                      strokeWidth="1.5"
                    />
                    <ellipse cx="152" cy="42" rx="48" ry="8" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
                  </g>
                ) : (
                  <g>
                    {/* Modern flat-base saucepan */}
                    <rect
                      x="100"
                      y="38"
                      width="104"
                      height="40"
                      rx="4"
                      fill="#475569"
                      stroke="#cbd5e1"
                      strokeWidth="1.5"
                    />
                    <ellipse cx="152" cy="38" rx="52" ry="7" fill="#334155" stroke="#cbd5e1" strokeWidth="1.5" />
                    {/* Handle */}
                    <rect x="204" y="45" width="38" height="6" rx="3" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
                  </g>
                )}

                {/* Steam wisps when hot / boiling */}
                {telemetry.foodTempC > 65 && (
                  <g stroke="#e2e8f0" strokeWidth="1.5" fill="none" opacity={isBoiling ? 0.75 : 0.35}>
                    <path d="M132 30 Q127 20 134 11" />
                    <path d="M152 28 Q158 17 150 8" />
                    <path d="M172 30 Q167 20 174 11" />
                  </g>
                )}

                {/* Front Electronic Control Panel */}
                <rect x="44" y="114" width="216" height="86" rx="8" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />

                {/* Rotary Power Dial */}
                <circle cx="86" cy="157" r="22" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
                <line
                  x1="86"
                  y1="157"
                  x2={86 + 15 * Math.cos((((telemetry.powerWatts - 600) / 400) * 220 - 200) * (Math.PI / 180))}
                  y2={157 + 15 * Math.sin((((telemetry.powerWatts - 600) / 400) * 220 - 200) * (Math.PI / 180))}
                  stroke="#14b8a6"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <text x="86" y="191" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                  {telemetry.powerWatts}W
                </text>

                {/* Digital Readout Screen */}
                <rect x="122" y="128" width="96" height="54" rx="5" fill="#020617" stroke="#1e293b" strokeWidth="1" />
                <text x="130" y="146" fill="#f59e0b" fontSize="13" fontWeight="bold" fontFamily="monospace">
                  {telemetry.plateTempC.toFixed(0)}°C PLATE
                </text>
                <text x="130" y="162" fill="#2dd4bf" fontSize="11" fontFamily="monospace">
                  BAT {battery.socPercent.toFixed(0)}%
                </text>
                <text x="130" y="176" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
                  POT {telemetry.foodTempC.toFixed(0)}°C
                </text>

                {/* Thermal Barrier / Heat Shield Callout Strip */}
                <rect x="44" y="102" width="216" height="6" rx="2" fill="#475569" />

                {/* Side Battery Receiver Bay & Slide-out Pack */}
                <g transform={`translate(${battery.lockedInCooker ? 0 : 48}, 0)`}>
                  {/* Battery Enclosure */}
                  <rect
                    x="274"
                    y="112"
                    width="88"
                    height="92"
                    rx="8"
                    fill="#334155"
                    stroke={battery.lockedInCooker ? '#14b8a6' : '#f59e0b'}
                    strokeWidth="2"
                  />
                  {/* Ergonomic Handle */}
                  <rect x="362" y="132" width="16" height="52" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
                  {/* Protected Terminal Connector */}
                  <rect x="268" y="144" width="8" height="28" rx="2" fill="#f59e0b" />
                  <text x="318" y="140" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="bold" fontFamily="monospace">
                    {battery.spec.energyWh}Wh
                  </text>
                  <text x="318" y="154" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="monospace">
                    {battery.spec.nominalVoltage}V LFP
                  </text>
                  {/* SoC Bar inside battery */}
                  <rect x="288" y="168" width="60" height="10" rx="2" fill="#0f172a" />
                  <rect
                    x="289"
                    y="169"
                    width={Math.max(2, (58 * battery.socPercent) / 100)}
                    height="8"
                    rx="1.5"
                    fill={battery.socPercent > 25 ? '#14b8a6' : '#f59e0b'}
                  />
                  <text x="318" y="193" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                    {battery.lockedInCooker ? 'LOCKED' : 'EJECTED'}
                  </text>
                </g>
              </svg>
              )}
            </div>

            {/* Live Quantitative Telemetry Readouts */}
            <div className="md:col-span-5 grid grid-cols-2 gap-3 font-mono tabular-nums">
              <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-400">BATTERY SOC</div>
                <div className="text-2xl font-bold text-teal-400 mt-1">
                  {battery.socPercent.toFixed(1)}
                  <span className="text-xs text-slate-400 ml-1">%</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {usableWhRemaining.toFixed(0)} Wh usable
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-400">PLATE TEMP</div>
                <div className="text-2xl font-bold text-amber-400 mt-1">
                  {telemetry.plateTempC.toFixed(0)}
                  <span className="text-xs text-slate-400 ml-1">°C</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Cutoff: 260°C
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-400">POT / FOOD</div>
                <div className="text-2xl font-bold text-white mt-1">
                  {telemetry.foodTempC.toFixed(0)}
                  <span className="text-xs text-slate-400 ml-1">°C</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {isBoiling ? 'Boiling achieved' : `${Math.round(progressRatio * 100)}% to boil`}
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-400">CELL TEMP</div>
                <div
                  className={`text-2xl font-bold mt-1 ${
                    battery.cellTempC > 48 ? 'text-rose-400' : 'text-slate-100'
                  }`}
                >
                  {battery.cellTempC.toFixed(1)}
                  <span className="text-xs text-slate-400 ml-1">°C</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  ΔT shield: {thermalDelta.toFixed(0)}°C
                </div>
              </div>

              <div className="col-span-2 bg-slate-950/60 border border-slate-800 rounded-lg p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-slate-400">DISCHARGE CURRENT</div>
                  <div className="text-lg font-bold text-white mt-0.5">
                    {currentAmps.toFixed(1)} <span className="text-xs text-slate-400">A @ {battery.spec.nominalVoltage}V</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">DELIVERED</div>
                  <div className="text-lg font-bold text-white mt-0.5">
                    {telemetry.energyConsumedWh.toFixed(0)} <span className="text-xs text-slate-400">Wh</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Electrical Architecture Live Path (§6) */}
          <div className="border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-300">
                Live Electrical Protection Path
              </span>
              <span className="text-xs font-mono text-slate-400">
                Thermal Isolation: {thermalDelta.toFixed(0)}°C separation
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
              {[
                {
                  name: 'Battery',
                  val: `${battery.spec.nominalVoltage}V`,
                  ok: battery.lockedInCooker && !batteryDepleted,
                },
                {
                  name: '30A Fuse',
                  val: telemetry.fuseIntact ? 'Intact' : 'Blown',
                  ok: telemetry.fuseIntact,
                },
                {
                  name: 'BMS Guard',
                  val: telemetry.bmsNominal ? 'Nominal' : 'Tripped',
                  ok: telemetry.bmsNominal,
                },
                {
                  name: 'DC Contactor',
                  val: telemetry.contactorClosed ? 'Closed' : 'Open',
                  ok: telemetry.contactorClosed,
                },
                {
                  name: 'Controller',
                  val: telemetry.isCooking ? `${telemetry.powerWatts}W` : 'Idle',
                  ok: !telemetry.faultState,
                },
                {
                  name: 'Heater Element',
                  val: telemetry.thermalCutoffTripped ? 'Cutoff' : `${telemetry.plateTempC.toFixed(0)}°C`,
                  ok: !telemetry.thermalCutoffTripped,
                },
              ].map((node, idx, arr) => (
                <div key={node.name} className="relative flex items-center gap-1.5">
                  <div
                    className={`w-full rounded-lg border px-2.5 py-2 font-mono ${
                      node.ok
                        ? 'bg-slate-950/70 border-slate-700 text-slate-200'
                        : 'bg-rose-950/60 border-rose-700 text-rose-200'
                    }`}
                  >
                    <div className="text-[10px] text-slate-400 truncate">{node.name}</div>
                    <div className="text-xs font-semibold mt-0.5 flex items-center gap-1">
                      {node.ok ? (
                        <ShieldCheck className="w-3 h-3 text-teal-400 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />
                      )}
                      <span className="truncate">{node.val}</span>
                    </div>
                  </div>
                  {idx < arr.length - 1 && (
                    <ArrowRight className="hidden sm:block w-3 h-3 text-slate-600 shrink-0 -mr-1" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Physical Prototype Visual & Mechanical Architecture Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pt-2">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="aspect-[4/3] w-full bg-slate-100 relative overflow-hidden">
            {!imageError ? (
              <img
                src="/src/assets/images/amasiga_cooker_prototype_1795546926059.jpg"
                alt="PBCS Amashyiga portable electric resistance cooker prototype with side-loading removable battery pack"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-600 p-6 text-center">
                <Flame className="w-10 h-10 text-teal-700 mb-2" />
                <p className="text-sm font-semibold text-slate-800">PBCS Cooker — Amashyiga Industrial Prototype</p>
                <p className="text-xs text-slate-500 mt-1">Square housing · Round plate · Side removable battery</p>
              </div>
            )}
          </div>
          <div className="p-5 flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Industrial Concept · Electric Resistance Heating
              </p>
              <h2 className="text-base font-bold text-slate-900 mt-1">
                Amashyiga Physical Enclosure &amp; Ergonomics
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Designed around repairability and daily Kigali kitchen conditions: a square footprint prevents tipping, a recessed side receiver accepts 2–5 kg packs, and a mechanical interlock cuts power before extraction.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-mono text-slate-500">
              <span>Cooker Target: 1 Zone</span>
              <span>Power: 600–1,000W</span>
              <span>Pack: 2–5 kg</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Mechanical &amp; Thermal Stack Architecture
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Nine integrated subsystems isolating the cooking plate from the LiFePO4 battery pack
              </p>
            </div>
            <Zap className="w-4 h-4 text-teal-700 shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-5 gap-y-4">
            {MECHANICAL_LAYERS.map((layer) => (
              <div key={layer.step} className="border-t border-slate-100 pt-3">
                <div className="text-xs font-mono text-teal-700 font-semibold">{layer.step}</div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">{layer.name}</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{layer.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
