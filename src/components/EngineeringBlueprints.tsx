import React, { useState } from 'react';
import { ExchangeStation } from '../data/pbcsData';
import { ActiveBatteryState, CookerTelemetry } from './CookerBench';
import {
  ArrowDown,
  ArrowRight,
  BatteryCharging,
  CheckCircle2,
  Copy,
  Cpu,
  Flame,
  Lock,
  ShieldCheck,
  Sun,
  Zap,
} from 'lucide-react';

interface EngineeringBlueprintsProps {
  battery: ActiveBatteryState;
  telemetry: CookerTelemetry;
  stations: ExchangeStation[];
  solarIrradiancePct: number;
  onChangeSolarIrradiance: (pct: number) => void;
  onOpenSwapModal: () => void;
  onJumpToTab: (tab: 'cooker' | 'stations' | 'lab' | 'ledger') => void;
}

const EXCHANGE_STEPS = [
  { step: 1, title: 'Customer Arrives', detail: 'Customer brings depleted PBCS battery from Amashyiga cooker.' },
  { step: 2, title: 'Returns Used Battery', detail: 'Pack slides into empty receiving slot with recessed connector.' },
  { step: 3, title: 'Station Checks Battery', detail: 'BMS telemetry checks SoC, cell balance, temperature & fault flags.' },
  { step: 4, title: 'Battery Identification', detail: 'Identification chip & customer QR ID log lifecycle cycle count.' },
  { step: 5, title: 'Customer Pays Exchange Fee', detail: 'MTN MoMo, Airtel Money, Subscription Pass, or Deposit ledger.' },
  { step: 6, title: 'Charged Battery Released', detail: 'Station unlocks a 100% SoC compartment bay.' },
  { step: 7, title: 'Customer Takes Battery', detail: 'Ergonomic 2–5 kg pack carried home with protective handle.' },
  { step: 8, title: 'Connects to Amashyiga', detail: 'Locking connector engages mechanical & electrical interlock.' },
  { step: 9, title: 'Cooking Starts', detail: 'Power control energizes heating element (600–1,000W).' },
];

const TEXT_DIAGRAM_REFERENCE = `1. FULL SYSTEM ARCHITECTURE
SUNLIGHT -> [SOLAR PANELS 500-800W] -> [DC COMBINER BOX] -> [SOLAR MPPT CHARGER]
-> [BATTERY CHARGING] -> [REMOVABLE BATTERY: LiFePO4 Cells | BMS | Connector]
-> [POWER CONTROL] -> [SAFETY PROTECTION] -> [AMASHYIGA: Heating Element | Temp Control | Cooking Surface]
-> [COOKING POT] -> COOKING

2. AMASHYIGA INTERNAL STRUCTURE (TOP TO BOTTOM)
[NORMAL COOKING POT: FOOD / WATER]
  => [COOKING SURFACE]
  => [HEATING ELEMENT]
  => [TEMPERATURE SENSOR]
  => [INSULATION LAYER]
  => [POWER CONTROL]
  => [BATTERY CONNECTOR]
  => [PROTECTIVE HOUSING]

3. REMOVABLE BATTERY ARCHITECTURE & ELECTRICAL PATHS
EXTERNAL: PBCS Logo · [BATTERY DISPLAY 100%] · Battery Pack · Charging Port · Power Output Port · Locking System · Battery Handle
INTERNAL: Battery Housing -> Lithium Cells (Cell 1..6+) -> BMS -> Temperature Sensors -> Main Power Connector -> ID Chip
ELECTRICAL: Lithium Cells -> BMS -> (Temperature Protection | Overcurrent Protection) -> Main DC Output -> Power Connector -> Amashyiga Cooker
CHARGING: Solar Panels -> Solar Controller -> Battery Charger -> Charging Port -> Battery Cells -> Battery BMS -> Fully Charged
CONNECTION: PBCS Battery -> Locking Connector -> Power Control -> Amashyiga Heating System -> Cooking

4. SOLAR CHARGING STATION & EXCHANGE PROCESS
STATION: Solar Panels -> MPPT Controller -> Charging Manager -> (Slot 1 | Slot 2 | Slot 3) -> Batteries -> Charging Status Monitoring
EXCHANGE: Customer Arrives -> Returns Used Battery -> Station Checks Battery -> Battery Identification -> Customer Pays Exchange Fee -> Charged Battery Released -> Customer Takes Battery -> Connects to Amashyiga -> Cooking Starts`;

export const EngineeringBlueprints: React.FC<EngineeringBlueprintsProps> = ({
  battery,
  telemetry,
  stations,
  solarIrradiancePct,
  onChangeSolarIrradiance,
  onOpenSwapModal,
  onJumpToTab,
}) => {
  const [viewMode, setViewMode] = useState<'interactive' | 'text'>('interactive');
  const [batterySubTab, setBatterySubTab] = useState<'external' | 'internal' | 'electrical' | 'charging'>('external');
  const [activeExchangeStep, setActiveExchangeStep] = useState<number>(1);
  const [copiedText, setCopiedText] = useState(false);

  const primaryStation = stations[0];
  const liveSolarWatts = Math.round(
    primaryStation.solarArrayWatts * (solarIrradiancePct / 100)
  );
  const mpptOutputWatts = Math.round(liveSolarWatts * primaryStation.mpptEfficiency);

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(TEXT_DIAGRAM_REFERENCE);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // ignore clipboard denial in restricted iframe
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wide text-teal-700 mb-1.5">
            PBCS Engineering Blueprints · Solar-to-Cooking System Schematics
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Complete System &amp; Battery Architecture Diagrams
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Interactive schematics wired to live simulator telemetry—covering the 500–800W solar MPPT pipeline, Amashyiga 8-layer internal stack, removable battery electrical paths, and 9-step exchange flow.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('interactive')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'interactive'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Interactive Schematics
          </button>
          <button
            type="button"
            onClick={() => setViewMode('text')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'text'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Text Diagram Spec
          </button>
        </div>
      </div>

      {viewMode === 'text' ? (
        <div className="bg-slate-900 text-slate-100 border border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-white">
                Complete Text Engineering Specification
              </h2>
              <p className="text-xs text-slate-400">
                Standardized ASCII architecture reference for PBCS Solar, Battery, Amashyiga, and Exchange workflows
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700 whitespace-nowrap shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              {copiedText ? 'Copied' : 'Copy Spec'}
            </button>
          </div>
          <pre className="text-xs font-mono leading-relaxed text-teal-200 overflow-x-auto whitespace-pre">
            {TEXT_DIAGRAM_REFERENCE}
          </pre>
        </div>
      ) : (
        <div className="space-y-8">
          {/* 1. Full End-to-End System Architecture */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  01. Full System Architecture (Sunlight to Cooking)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Adjust solar irradiance to inspect live 500–800W PV harvesting into the Amashyiga cooking chain
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label htmlFor="blueprint-solar" className="text-xs font-medium text-slate-700 whitespace-nowrap">
                  Solar Irradiance: <span className="font-mono font-bold">{solarIrradiancePct}%</span>
                </label>
                <input
                  id="blueprint-solar"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={solarIrradiancePct}
                  onChange={(e) => onChangeSolarIrradiance(Number(e.target.value))}
                  className="w-32 accent-amber-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Row 1: Solar Generation & Charging */}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-stretch">
              {[
                {
                  title: 'Sunlight',
                  sub: `${solarIrradiancePct}% irradiance`,
                  metric: `${Math.round(solarIrradiancePct * 10)} W/m²`,
                  icon: <Sun className="w-4 h-4 text-amber-600" />,
                  active: solarIrradiancePct > 10,
                },
                {
                  title: 'Solar Panels',
                  sub: `500–800W Array (${primaryStation.solarArrayWatts}W)`,
                  metric: `${liveSolarWatts} W DC`,
                  icon: <Sun className="w-4 h-4 text-amber-600" />,
                  active: liveSolarWatts > 0,
                },
                {
                  title: 'DC Combiner Box',
                  sub: 'Surge & String Isolation',
                  metric: `${(liveSolarWatts / 48).toFixed(1)} A`,
                  icon: <Zap className="w-4 h-4 text-slate-700" />,
                  active: liveSolarWatts > 0,
                },
                {
                  title: 'Solar MPPT Charger',
                  sub: `${Math.round(primaryStation.mpptEfficiency * 100)}% Tracking Eff.`,
                  metric: `${mpptOutputWatts} W Out`,
                  icon: <Cpu className="w-4 h-4 text-teal-700" />,
                  active: mpptOutputWatts > 0,
                },
                {
                  title: 'Battery Charging',
                  sub: 'Multi-slot CC/CV stage',
                  metric: `${(mpptOutputWatts / 54.6).toFixed(1)} A @ 54.6V`,
                  icon: <BatteryCharging className="w-4 h-4 text-teal-700" />,
                  active: mpptOutputWatts > 0,
                },
              ].map((node, i) => (
                <div key={node.title} className="flex items-center gap-2">
                  <div
                    className={`w-full h-full rounded-xl border p-3.5 flex flex-col justify-between ${
                      node.active ? 'bg-amber-50/40 border-amber-200' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{node.title}</span>
                      {node.icon}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">{node.sub}</div>
                    <div className="text-xs font-mono font-semibold text-slate-900 mt-2">{node.metric}</div>
                  </div>
                  {i < 4 && <ArrowRight className="hidden sm:block w-4 h-4 text-slate-400 shrink-0" />}
                </div>
              ))}
            </div>

            {/* Coupling Arrow */}
            <div className="flex items-center justify-center gap-2 text-xs font-mono text-slate-500">
              <ArrowDown className="w-4 h-4 text-teal-700" />
              <span>Removable Battery Swapped &amp; Locked into Amashyiga Cooker</span>
            </div>

            {/* Row 2: Battery -> Power Control -> Safety -> Amashyiga -> Pot */}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-stretch">
              {[
                {
                  title: 'Removable Battery',
                  sub: 'LiFePO4 · BMS · Connector',
                  metric: `${battery.batteryId} · ${battery.socPercent.toFixed(0)}%`,
                  action: () => onJumpToTab('lab'),
                  ok: battery.lockedInCooker,
                },
                {
                  title: 'Power Control',
                  sub: '600–1,000W Regulation',
                  metric: telemetry.isCooking ? `${telemetry.powerWatts} W Active` : `${telemetry.powerWatts} W Set`,
                  action: () => onJumpToTab('cooker'),
                  ok: !telemetry.faultState,
                },
                {
                  title: 'Safety Protection',
                  sub: 'Fuse · BMS · DC Contactor',
                  metric: telemetry.contactorClosed ? 'Contactor Closed' : 'Contactor Open',
                  action: () => onJumpToTab('cooker'),
                  ok: telemetry.contactorClosed && !telemetry.faultState,
                },
                {
                  title: 'Amashyiga Unit',
                  sub: 'Element · Temp · Surface',
                  metric: `${telemetry.plateTempC.toFixed(0)} °C Plate`,
                  action: () => onJumpToTab('cooker'),
                  ok: !telemetry.thermalCutoffTripped,
                },
                {
                  title: 'Cooking Pot',
                  sub: 'Food / Water Load',
                  metric: `${telemetry.foodTempC.toFixed(0)} °C Pot`,
                  action: () => onJumpToTab('cooker'),
                  ok: true,
                },
              ].map((node, i) => (
                <div key={node.title} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={node.action}
                    className={`w-full h-full text-left rounded-xl border p-3.5 flex flex-col justify-between transition-colors hover:border-teal-400 ${
                      node.ok ? 'bg-teal-50/30 border-teal-200' : 'bg-rose-50 border-rose-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{node.title}</span>
                      <ShieldCheck className={`w-4 h-4 ${node.ok ? 'text-teal-700' : 'text-rose-600'}`} />
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">{node.sub}</div>
                    <div className="text-xs font-mono font-semibold text-slate-900 mt-2">{node.metric}</div>
                  </button>
                  {i < 4 && <ArrowRight className="hidden sm:block w-4 h-4 text-slate-400 shrink-0" />}
                </div>
              ))}
            </div>
          </section>

          {/* 2. Amashyiga Internal Structure + 3. Removable Battery Architecture */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Amashyiga Internal Vertical Stack */}
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  02. Amashyiga Internal Structure &amp; Connection
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Vertical cross-section from cooking pot down to protective housing
                </p>
              </div>

              <div className="space-y-1.5 font-mono text-xs">
                {[
                  { layer: 'NORMAL COOKING POT (FOOD / WATER)', val: `${telemetry.foodTempC.toFixed(0)}°C`, tone: 'bg-slate-100 border-slate-300 text-slate-900' },
                  { layer: 'COOKING SURFACE (ROUND PLATE)', val: `${telemetry.plateTempC.toFixed(0)}°C`, tone: telemetry.plateTempC > 80 ? 'bg-amber-100 border-amber-300 text-amber-950' : 'bg-slate-100 border-slate-300 text-slate-900' },
                  { layer: 'HEATING ELEMENT (RESISTANCE)', val: telemetry.isCooking ? `${telemetry.powerWatts}W` : 'IDLE', tone: telemetry.isCooking ? 'bg-orange-100 border-orange-300 text-orange-950' : 'bg-slate-100 border-slate-300 text-slate-700' },
                  { layer: 'TEMPERATURE SENSOR (THERMAL LOOP)', val: telemetry.thermalCutoffTripped ? 'TRIP' : 'OK', tone: 'bg-slate-50 border-slate-200 text-slate-800' },
                  { layer: 'INSULATION LAYER (THERMAL BARRIER)', val: `Δ${(telemetry.plateTempC - battery.cellTempC).toFixed(0)}°C`, tone: 'bg-teal-50 border-teal-200 text-teal-900' },
                  { layer: 'POWER CONTROL (SOLID-STATE)', val: telemetry.contactorClosed ? 'CLOSED' : 'OPEN', tone: 'bg-slate-50 border-slate-200 text-slate-800' },
                  { layer: 'BATTERY CONNECTOR (LOCKING BAY)', val: battery.lockedInCooker ? 'LOCKED' : 'EJECTED', tone: 'bg-slate-50 border-slate-200 text-slate-800' },
                  { layer: 'PROTECTIVE HOUSING (SQUARE BODY)', val: 'IP-SEALED', tone: 'bg-slate-900 border-slate-900 text-white' },
                ].map((item) => (
                  <div
                    key={item.layer}
                    className={`border rounded-lg px-3 py-2 flex items-center justify-between ${item.tone}`}
                  >
                    <span className="font-semibold truncate">{item.layer}</span>
                    <span className="ml-2 shrink-0 font-bold">{item.val}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
                Connection sequence: <span className="font-mono text-slate-900">PBCS Battery → Locking Connector → Power Control → Amashyiga Heating System → Cooking</span>
              </div>
            </section>

            {/* Removable Battery Multi-View Architecture */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    03. PBCS Removable Battery Architecture
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Inspect external ports, internal cell matrix, discharge protection, and solar charging path
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-[11px] font-semibold">
                  {(
                    [
                      { id: 'external', label: 'External' },
                      { id: 'internal', label: 'Internal' },
                      { id: 'electrical', label: 'Electrical' },
                      { id: 'charging', label: 'Charging' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setBatterySubTab(t.id)}
                      className={`px-2.5 py-1 rounded transition-colors ${
                        batterySubTab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {batterySubTab === 'external' && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center my-auto">
                  {/* Visual Battery Pack Front Elevation */}
                  <div className="sm:col-span-5 bg-slate-900 text-white rounded-xl p-4 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                      <span>PBCS LOGO</span>
                      <span>{battery.spec.weightKg} kg</span>
                    </div>
                    <div className="bg-slate-950 border border-slate-700 rounded-lg p-3 text-center font-mono">
                      <div className="text-[10px] text-slate-400">BATTERY DISPLAY</div>
                      <div className="text-2xl font-bold text-teal-400 mt-0.5">
                        {battery.socPercent.toFixed(0)}%
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{battery.batteryId}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                      <div className="bg-slate-800 rounded p-2 text-center">Charging Port</div>
                      <div className="bg-slate-800 rounded p-2 text-center">Power Output</div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <Lock className="w-3 h-3 text-teal-400" />
                        Locking System
                      </span>
                      <span>Ergonomic Handle</span>
                    </div>
                  </div>

                  <div className="sm:col-span-7 space-y-2.5 text-xs">
                    <div className="border border-slate-200 rounded-lg p-3">
                      <div className="font-semibold text-slate-900">Integrated SoC Display &amp; ID Chip</div>
                      <p className="text-slate-600 mt-0.5">
                        Front display shows live percentage ({battery.socPercent.toFixed(0)}%) while an embedded identification chip logs cycles ({battery.cycleCount}) at every station swap.
                      </p>
                    </div>
                    <div className="border border-slate-200 rounded-lg p-3">
                      <div className="font-semibold text-slate-900">Dual Protected Ports</div>
                      <p className="text-slate-600 mt-0.5">
                        Dedicated station Charging Port and recessed Amashyiga Power Output Port prevent accidental pin contact.
                      </p>
                    </div>
                    <div className="border border-slate-200 rounded-lg p-3">
                      <div className="font-semibold text-slate-900">Mechanical Locking System &amp; Handle</div>
                      <p className="text-slate-600 mt-0.5">
                        Carrying handle built for 2–5 kg transport; mechanical latch disconnects power before pack slide-out.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {batterySubTab === 'internal' && (
                <div className="space-y-4 my-auto">
                  <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono text-slate-600">
                      <span className="font-bold text-slate-900">BATTERY HOUSING ({battery.spec.cellConfig})</span>
                      <span>{battery.spec.nominalVoltage}V LiFePO4</span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 font-mono text-xs">
                      {[1, 2, 3, 4, 5, 6].map((cell) => (
                        <div key={cell} className="bg-white border border-slate-200 rounded-lg p-2 text-center">
                          <div className="text-[10px] text-slate-400">CELL {cell}</div>
                          <div className="font-bold text-teal-700 mt-0.5">3.20V</div>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
                      <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400">BMS</div>
                        <div className="font-semibold text-slate-900">Balancing &amp; Cutoff</div>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400">TEMP SENSORS</div>
                        <div className="font-semibold text-slate-900">{battery.cellTempC.toFixed(1)} °C Nominal</div>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400">MAIN CONNECTOR</div>
                        <div className="font-semibold text-slate-900">ID Chip + DC Out</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {batterySubTab === 'electrical' && (
                <div className="space-y-3 my-auto font-mono text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center font-semibold text-slate-900">
                    LITHIUM BATTERY CELLS ({battery.spec.energyWh}Wh)
                  </div>
                  <div className="flex justify-center"><ArrowDown className="w-4 h-4 text-slate-400" /></div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center font-semibold text-slate-900">
                    BATTERY MANAGEMENT SYSTEM (BMS)
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-teal-50/50 border border-teal-200 rounded-lg p-3 text-center">
                      <div className="font-semibold text-teal-900">TEMPERATURE PROTECTION</div>
                      <div className="text-[11px] text-slate-600 mt-0.5">Live: {battery.cellTempC.toFixed(1)}°C / Max 55°C</div>
                    </div>
                    <div className="bg-teal-50/50 border border-teal-200 rounded-lg p-3 text-center">
                      <div className="font-semibold text-teal-900">OVERCURRENT PROTECTION</div>
                      <div className="text-[11px] text-slate-600 mt-0.5">Limit: {battery.spec.maxContinuousDischargeA}A Continuous</div>
                    </div>
                  </div>
                  <div className="flex justify-center"><ArrowDown className="w-4 h-4 text-slate-400" /></div>
                  <div className="bg-slate-900 text-white rounded-lg p-3 text-center font-semibold">
                    MAIN DC OUTPUT → POWER CONNECTOR → AMASHYIGA COOKER
                  </div>
                </div>
              )}

              {batterySubTab === 'charging' && (
                <div className="grid grid-cols-1 sm:grid-cols-7 gap-2 items-center my-auto font-mono text-xs">
                  {[
                    'Solar Panels',
                    'Solar Controller',
                    'Battery Charger',
                    'Charging Port',
                    'Battery Cells',
                    'Battery BMS',
                    'Fully Charged',
                  ].map((step, idx, arr) => (
                    <React.Fragment key={step}>
                      <div
                        className={`rounded-lg border p-2.5 text-center ${
                          idx === arr.length - 1
                            ? 'bg-teal-700 text-white border-teal-700 font-bold'
                            : 'bg-slate-50 border-slate-200 text-slate-800 font-semibold'
                        }`}
                      >
                        {step}
                      </div>
                    </React.Fragment>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Active Pack: <span className="font-mono font-semibold text-slate-800">{battery.spec.label}</span></span>
                <button
                  type="button"
                  onClick={() => onJumpToTab('lab')}
                  className="font-semibold text-teal-700 hover:underline"
                >
                  Open Battery Lab →
                </button>
              </div>
            </section>
          </div>

          {/* 4. Solar Charging Station + 5. 9-Step Battery Exchange Process */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Solar Charging Station Diagram */}
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  04. Solar Charging Station Architecture
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live feed from {primaryStation.name} ({primaryStation.solarArrayWatts}W array)
                </p>
              </div>

              <div className="space-y-2.5 text-xs font-mono">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-center justify-between">
                  <span className="font-bold text-amber-950">SOLAR PANELS ({primaryStation.solarArrayWatts}W)</span>
                  <span className="font-bold text-amber-900">{liveSolarWatts}W</span>
                </div>
                <div className="flex justify-center"><ArrowDown className="w-3.5 h-3.5 text-slate-400" /></div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between">
                  <span className="font-bold text-slate-900">MPPT CONTROLLER</span>
                  <span className="text-teal-700 font-bold">{mpptOutputWatts}W ({Math.round(primaryStation.mpptEfficiency * 100)}%)</span>
                </div>
                <div className="flex justify-center"><ArrowDown className="w-3.5 h-3.5 text-slate-400" /></div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center font-bold text-slate-900">
                  CHARGING MANAGER
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  {primaryStation.slots.slice(0, 3).map((sl) => (
                    <div
                      key={sl.slotNumber}
                      className={`rounded-lg border p-2.5 text-center ${
                        sl.status === 'ready'
                          ? 'bg-teal-50 border-teal-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="text-[10px] text-slate-500">SLOT {sl.slotNumber}</div>
                      <div className="font-bold text-slate-900 mt-0.5 truncate">{sl.batteryId ?? 'EMPTY'}</div>
                      <div className="text-[11px] text-teal-800 mt-0.5">{sl.socPercent}%</div>
                    </div>
                  ))}
                </div>

                <div className="bg-slate-900 text-white rounded-lg p-2.5 text-center">
                  CHARGING STATUS MONITORING
                </div>
              </div>

              <button
                type="button"
                onClick={() => onJumpToTab('stations')}
                className="w-full py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors"
              >
                Manage All Station Bays →
              </button>
            </section>

            {/* 9-Step Customer Battery Exchange Process */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    05. 9-Step Battery Exchange Process
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Click any step to trace the operational handoff from arrival to cooking start
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenSwapModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Flame className="w-3.5 h-3.5" />
                  Run Live Swap
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {EXCHANGE_STEPS.map((item) => {
                  const isActive = activeExchangeStep === item.step;
                  const isPast = item.step < activeExchangeStep;
                  return (
                    <button
                      key={item.step}
                      type="button"
                      onClick={() => setActiveExchangeStep(item.step)}
                      className={`text-left rounded-xl border p-3 transition-colors ${
                        isActive
                          ? 'bg-teal-50 border-teal-500'
                          : isPast
                          ? 'bg-slate-50 border-slate-200'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className={isActive ? 'font-bold text-teal-800' : 'text-slate-500'}>
                          STEP 0{item.step}
                        </span>
                        {isPast && <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />}
                      </div>
                      <div className="text-xs font-bold text-slate-900 mt-1">{item.title}</div>
                      <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{item.detail}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
