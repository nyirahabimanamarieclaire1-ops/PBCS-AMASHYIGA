import React, { useState } from 'react';
import {
  BATTERY_SPECS,
  ExchangeStation,
  StationSlot,
} from '../data/pbcsData';
import { ActiveBatteryState } from './CookerBench';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Sun,
  Zap,
} from 'lucide-react';

interface ExchangeStationsProps {
  stations: ExchangeStation[];
  activeBattery: ActiveBatteryState;
  solarIrradiancePct: number;
  onChangeSolarIrradiance: (pct: number) => void;
  onTogglePowerSource: (stationId: string) => void;
  onSimulateChargingTick: (stationId: string) => void;
  onToggleSlotFault: (stationId: string, slotNumber: number) => void;
  onInitiateSwapAtSlot: (stationId: string, slot: StationSlot) => void;
}

export const ExchangeStations: React.FC<ExchangeStationsProps> = ({
  stations,
  activeBattery,
  solarIrradiancePct,
  onChangeSolarIrradiance,
  onTogglePowerSource,
  onSimulateChargingTick,
  onToggleSlotFault,
  onInitiateSwapAtSlot,
}) => {
  const [selectedStationId, setSelectedStationId] = useState<string>(stations[0].id);
  const [imgError, setImgError] = useState(false);

  const station = stations.find((s) => s.id === selectedStationId) ?? stations[0];

  const readyCount = station.slots.filter((s) => s.status === 'ready').length;
  const chargingCount = station.slots.filter((s) => s.status === 'charging').length;
  const emptyCount = station.slots.filter((s) => s.status === 'empty').length;
  const faultCount = station.slots.filter((s) => s.status === 'fault').length;

  const getSpecLabel = (specId: string | null) => {
    const spec = BATTERY_SPECS.find((b) => b.id === specId);
    return spec ? `${spec.energyWh}Wh (${spec.weightKg}kg)` : 'Unassigned';
  };

  return (
    <div className="space-y-8">
      {/* Header & Station Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wide text-teal-700 mb-1.5">
            Kigali Pilot Network · 3–5 Compartment Modular Kiosks
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Battery Charging &amp; Exchange Stations
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Monitor individual charging bays, test fault isolation, toggle REG grid vs. solar-hybrid charging, and execute a real battery exchange with your active Amashyiga cooker pack.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {stations.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedStationId(s.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                station.id === s.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {s.name.replace(' Pilot Hub', '').replace(' Food Vending Bay', '').replace(' Student Commons Station', '')}
            </button>
          ))}
        </div>
      </div>

      {/* Active Station Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="col-span-2 lg:col-span-1 bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-teal-700" />
            Pilot Location
          </div>
          <div className="text-sm font-bold text-slate-900 mt-1">{station.district}</div>
          <div className="text-xs text-slate-500 mt-0.5">{station.customerSegment}</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 font-mono tabular-nums">
          <div className="text-xs font-sans text-slate-500">Ready for Swap</div>
          <div className="text-2xl font-bold text-teal-700 mt-1">
            {readyCount} <span className="text-xs font-normal text-slate-400">/ {station.slots.length} bays</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 font-mono tabular-nums">
          <div className="text-xs font-sans text-slate-500">Active Charging</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {chargingCount} <span className="text-xs font-normal text-slate-400">packs</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 font-mono tabular-nums">
          <div className="text-xs font-sans text-slate-500">Empty / Fault</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {emptyCount} <span className="text-xs font-normal text-slate-400">open</span>
            {faultCount > 0 && (
              <span className="text-sm font-semibold text-rose-600 ml-2">· {faultCount} fault</span>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
          <div className="text-xs text-slate-500">Energy Supply</div>
          <div className="flex items-center justify-between gap-2 mt-1">
            <span className="text-xs font-semibold text-slate-900 truncate">{station.powerSource}</span>
            <button
              type="button"
              onClick={() => onTogglePowerSource(station.id)}
              className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md whitespace-nowrap shrink-0"
            >
              Switch
            </button>
          </div>
        </div>
      </div>

      {/* Solar Charging Station MPPT Pipeline */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-amber-950 font-semibold">
            Solar Panels ({station.solarArrayWatts}W) → {Math.round(station.solarArrayWatts * (solarIrradiancePct / 100))}W
          </span>
          <span className="text-slate-400">→</span>
          <span className="px-2.5 py-1 rounded bg-slate-50 border border-slate-200 text-slate-800">
            MPPT ({Math.round(station.mpptEfficiency * 100)}%) → {Math.round(station.solarArrayWatts * (solarIrradiancePct / 100) * station.mpptEfficiency)}W
          </span>
          <span className="text-slate-400">→</span>
          <span className="px-2.5 py-1 rounded bg-teal-50 border border-teal-200 text-teal-900 font-semibold">
            Charging Manager ({chargingCount} active bays)
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <label htmlFor="station-solar-slider" className="text-xs font-medium text-slate-700 whitespace-nowrap">
            Sunlight: <span className="font-mono font-bold">{solarIrradiancePct}%</span>
          </label>
          <input
            id="station-solar-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            value={solarIrradiancePct}
            onChange={(e) => onChangeSolarIrradiance(Number(e.target.value))}
            className="w-28 accent-amber-600 cursor-pointer"
          />
        </div>
      </div>

      {/* Main 2-column Station Compartments + Physical Kiosk Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Compartments Matrix */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {station.name} — Compartment Telemetry
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Your Cooker Bench holds <span className="font-mono font-semibold text-slate-800">{activeBattery.batteryId}</span> ({activeBattery.socPercent.toFixed(0)}% SoC). Select any Ready bay to swap.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSimulateChargingTick(station.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Advance Charge (+15%)
            </button>
          </div>

          <div className="space-y-3">
            {station.slots.map((slot) => (
              <div
                key={slot.slotNumber}
                className={`rounded-xl border p-4 transition-colors ${
                  slot.status === 'fault'
                    ? 'bg-rose-50/50 border-rose-200'
                    : slot.status === 'ready'
                    ? 'bg-teal-50/30 border-teal-200'
                    : 'bg-slate-50/60 border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Left Slot ID & Battery Metadata */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 text-xs font-mono">
                      <span className="font-bold text-slate-900">BAY 0{slot.slotNumber}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      {slot.status === 'ready' && (
                        <span className="inline-flex items-center gap-1 font-sans font-semibold text-teal-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                          Ready (100%)
                        </span>
                      )}
                      {slot.status === 'charging' && (
                        <span className="inline-flex items-center gap-1 font-sans font-semibold text-amber-800">
                          <Zap className="w-3.5 h-3.5 text-amber-600" />
                          Charging ({slot.chargerCurrentA.toFixed(1)}A)
                        </span>
                      )}
                      {slot.status === 'empty' && (
                        <span className="font-sans font-medium text-slate-500">
                          Empty Receiving Bay
                        </span>
                      )}
                      {slot.status === 'fault' && (
                        <span className="inline-flex items-center gap-1 font-sans font-semibold text-rose-800">
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-700" />
                          Fault Isolated
                        </span>
                      )}
                    </div>

                    {slot.batteryId ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span className="font-mono font-semibold text-slate-900">{slot.batteryId}</span>
                        <span aria-hidden="true">·</span>
                        <span>{getSpecLabel(slot.specId)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{slot.cycleCount} cycles</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">SoH {slot.sohPercent.toFixed(1)}%</span>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Available to receive depleted battery during customer swap.
                      </p>
                    )}

                    {slot.faultReason && (
                      <p className="text-xs text-rose-800 mt-1 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        {slot.faultReason}
                      </p>
                    )}
                  </div>

                  {/* Right Telemetry + Action */}
                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    {slot.batteryId && (
                      <div className="flex items-center gap-4 font-mono tabular-nums text-xs">
                        <div>
                          <div className="text-[10px] text-slate-400">TEMP</div>
                          <div className={slot.tempC > 44 ? 'font-bold text-rose-700' : 'font-semibold text-slate-800'}>
                            {slot.tempC.toFixed(1)}°C
                          </div>
                        </div>
                        <div className="w-20">
                          <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                            <span>SOC</span>
                            <span className="text-slate-800 font-semibold">{slot.socPercent.toFixed(0)}%</span>
                          </div>
                          <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                slot.status === 'fault'
                                  ? 'bg-rose-500'
                                  : slot.socPercent >= 99
                                  ? 'bg-teal-600'
                                  : 'bg-amber-500'
                              }`}
                              style={{ width: `${slot.socPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {slot.status === 'ready' && (
                        <button
                          type="button"
                          onClick={() => onInitiateSwapAtSlot(station.id, slot)}
                          disabled={emptyCount === 0}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          Swap This Pack
                        </button>
                      )}
                      {slot.batteryId && (
                        <button
                          type="button"
                          onClick={() => onToggleSlotFault(station.id, slot.slotNumber)}
                          className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          {slot.status === 'fault' ? 'Clear Fault' : 'Test Fault'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Kiosk Field Context */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="aspect-[16/9] w-full bg-slate-100 relative overflow-hidden">
              {!imgError ? (
                <img
                  src="/src/assets/images/kigali_exchange_station_1795546926289.jpg"
                  alt="Modular 5-bay PBCS battery exchange kiosk in a Kigali neighborhood storefront"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-6 text-center">
                  <BatteryCharging className="w-9 h-9 text-teal-700 mb-2" />
                  <p className="text-sm font-semibold text-slate-800">Kigali 5-Bay Exchange Station</p>
                </div>
              )}
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs font-medium text-slate-500">
                Pilot Kiosk Specification · 3–5 Bays
              </p>
              <h3 className="text-base font-bold text-slate-900">
                Station Safety &amp; Payment Architecture
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Each compartment contains an individual isolated charger, thermal sensor, RFID/BMS pack identifier, and mechanical door lock. Empty bays receive depleted batteries first so swap turnaround stays under 60 seconds.
              </p>
              <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Grid Tariff ({station.powerSource})</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {station.powerSource === 'Solar + Grid Hybrid' ? '145' : station.gridTariffRwfPerKwh} RWF/kWh
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Channels</span>
                  <span className="font-medium text-slate-900">MTN MoMo · Airtel Money</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Solar Opportunity</span>
                  <span className="inline-flex items-center gap-1 font-medium text-teal-800">
                    <Sun className="w-3.5 h-3.5" />
                    {station.powerSource === 'Solar + Grid Hybrid' ? 'Active PV Offset' : 'Grid Only'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
