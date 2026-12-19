/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  BATTERY_SPECS,
  BatterySpec,
  COOKING_PRESETS,
  COOKWARE_TYPES,
  CookingPreset,
  CookwareType,
  ExchangeStation,
  ExchangeTransaction,
  INITIAL_RISKS,
  INITIAL_ROADMAP,
  INITIAL_STATIONS,
  INITIAL_TRANSACTIONS,
  PaymentChannel,
  PaymentPlan,
  RiskItem,
  RoadmapPhase,
  StationSlot,
} from './data/pbcsData';
import { ActiveBatteryState, CookerBench, CookerTelemetry } from './components/CookerBench';
import { ExchangeStations } from './components/ExchangeStations';
import { BatteryEngineeringLab } from './components/BatteryEngineeringLab';
import { PilotLedger } from './components/PilotLedger';
import { EngineeringBlueprints } from './components/EngineeringBlueprints';
import { SwapModal } from './components/SwapModal';

type ActiveTab = 'cooker' | 'stations' | 'lab' | 'blueprints' | 'ledger';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('cooker');

  // Shared system state
  const [selectedPreset, setSelectedPreset] = useState<CookingPreset>(COOKING_PRESETS[2]);
  const [selectedCookware, setSelectedCookware] = useState<CookwareType>(COOKWARE_TYPES[0]);
  const [simSpeed, setSimSpeed] = useState<1 | 10 | 30>(10);
  const [solarIrradiancePct, setSolarIrradiancePct] = useState<number>(80);

  const [activeBattery, setActiveBattery] = useState<ActiveBatteryState>({
    batteryId: 'PBCS-LFP-012',
    spec: BATTERY_SPECS[1], // 51.2V 8Ah (410Wh, 4.1 kg)
    socPercent: 94,
    cellTempC: 27.5,
    lockedInCooker: true,
    cycleCount: 38,
  });

  const [telemetry, setTelemetry] = useState<CookerTelemetry>({
    isCooking: false,
    powerWatts: COOKING_PRESETS[2].recommendedWatts,
    plateTempC: 26.0,
    foodTempC: 24.0,
    elapsedMinutes: 0,
    energyConsumedWh: 0,
    faultState: null,
    contactorClosed: true,
    fuseIntact: true,
    bmsNominal: true,
    thermalCutoffTripped: false,
  });

  const [stations, setStations] = useState<ExchangeStation[]>(INITIAL_STATIONS);
  const [transactions, setTransactions] = useState<ExchangeTransaction[]>(INITIAL_TRANSACTIONS);
  const [roadmap, setRoadmap] = useState<RoadmapPhase[]>(INITIAL_ROADMAP);
  const [risks, setRisks] = useState<RiskItem[]>(INITIAL_RISKS);

  // Swap modal state
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [swapPreselectStationId, setSwapPreselectStationId] = useState<string | undefined>(undefined);
  const [swapPreselectSlot, setSwapPreselectSlot] = useState<StationSlot | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Physics & thermal simulation tick
  useEffect(() => {
    const interval = setInterval(() => {
      setTelemetry((prev) => {
        const dtSeconds = (0.25 * simSpeed); // simulated seconds per 250ms tick
        const dtMinutes = dtSeconds / 60;
        const dtHours = dtSeconds / 3600;

        if (!prev.isCooking) {
          // Passive cool-down toward ambient 25°C
          if (prev.plateTempC <= 26 && prev.foodTempC <= 25) return prev;
          return {
            ...prev,
            plateTempC: Math.max(25, prev.plateTempC - 1.2 * dtMinutes * 4),
            foodTempC: Math.max(24, prev.foodTempC - 0.35 * dtMinutes * 4),
          };
        }

        // Active heating physics
        const energyUsedWh = prev.powerWatts * dtHours;
        const socDrop = (energyUsedWh / (activeBattery.spec.energyWh * activeBattery.spec.usableDepthOfDischarge)) * 100;

        // Target plate temp scales with power draw
        const targetPlateTemp = 120 + ((prev.powerWatts - 600) / 400) * 115;
        const nextPlateTemp =
          prev.plateTempC < targetPlateTemp
            ? Math.min(targetPlateTemp, prev.plateTempC + (prev.powerWatts / 18) * dtMinutes)
            : Math.max(targetPlateTemp, prev.plateTempC - 4 * dtMinutes);

        // Cookware thermal transfer to pot/food (capped at 100°C for water-based dishes unless frying)
        const maxPotTemp = selectedPreset.id === 'vendor-fry' ? 175 : 100;
        const effectiveHeatW =
          prev.powerWatts * selectedCookware.thermalEfficiency - selectedCookware.baseHeatLossW;
        const heatCapacityJPerC = selectedPreset.waterOrFoodMassKg * 3900;
        const potDeltaC = (effectiveHeatW * dtSeconds) / heatCapacityJPerC;
        const nextFoodTemp = Math.min(maxPotTemp, prev.foodTempC + Math.max(0.05, potDeltaC));

        // Update battery state inside setActiveBattery
        let cutoffReached = false;
        setActiveBattery((bat) => {
          const nextSoc = Math.max(8, bat.socPercent - socDrop);
          if (nextSoc <= 10) cutoffReached = true;
          // Battery cell temp rises mildly from discharge, isolated from plate
          const nextCellTemp = Math.min(41.5, bat.cellTempC + 0.18 * dtMinutes);
          return {
            ...bat,
            socPercent: nextSoc,
            cellTempC: nextCellTemp,
          };
        });

        if (cutoffReached) {
          return {
            ...prev,
            isCooking: false,
            contactorClosed: false,
            plateTempC: nextPlateTemp,
            foodTempC: nextFoodTemp,
            elapsedMinutes: prev.elapsedMinutes + dtMinutes,
            energyConsumedWh: prev.energyConsumedWh + energyUsedWh,
          };
        }

        return {
          ...prev,
          plateTempC: nextPlateTemp,
          foodTempC: nextFoodTemp,
          elapsedMinutes: prev.elapsedMinutes + dtMinutes,
          energyConsumedWh: prev.energyConsumedWh + energyUsedWh,
        };
      });
    }, 250);

    return () => clearInterval(interval);
  }, [simSpeed, activeBattery.spec, selectedCookware, selectedPreset]);

  const handleSelectPreset = (preset: CookingPreset) => {
    setSelectedPreset(preset);
    setTelemetry((prev) => ({
      ...prev,
      powerWatts: preset.recommendedWatts,
    }));
  };

  const handleSelectSpec = (spec: BatterySpec) => {
    setActiveBattery((prev) => ({
      ...prev,
      spec,
      socPercent: 98,
      cellTempC: 26.5,
      lockedInCooker: true,
    }));
    setTelemetry((prev) => ({
      ...prev,
      isCooking: false,
      elapsedMinutes: 0,
      energyConsumedWh: 0,
      contactorClosed: true,
      faultState: null,
      fuseIntact: true,
      bmsNominal: true,
      thermalCutoffTripped: false,
    }));
    showToast(`Loaded ${spec.label} onto Amashyiga bench.`);
  };

  const handleToggleCooking = () => {
    if (!activeBattery.lockedInCooker || telemetry.faultState || activeBattery.socPercent <= 10) return;
    setTelemetry((prev) => ({
      ...prev,
      isCooking: !prev.isCooking,
      contactorClosed: true,
    }));
  };

  const handleResetSession = () => {
    setActiveBattery((prev) => ({
      ...prev,
      socPercent: 98,
      cellTempC: 26.5,
      lockedInCooker: true,
    }));
    setTelemetry({
      isCooking: false,
      powerWatts: selectedPreset.recommendedWatts,
      plateTempC: 26.0,
      foodTempC: 24.0,
      elapsedMinutes: 0,
      energyConsumedWh: 0,
      faultState: null,
      contactorClosed: true,
      fuseIntact: true,
      bmsNominal: true,
      thermalCutoffTripped: false,
    });
  };

  const handleToggleBatteryLock = () => {
    setActiveBattery((prev) => {
      const nextLocked = !prev.lockedInCooker;
      setTelemetry((t) => ({
        ...t,
        isCooking: false,
        // Interlock forces DC contactor open before pack release
        contactorClosed: nextLocked && !t.faultState,
      }));
      return {
        ...prev,
        lockedInCooker: nextLocked,
      };
    });
  };

  const handleInjectFault = (faultType: 'overtemp' | 'overcurrent' | 'celltemp') => {
    if (faultType === 'overtemp') {
      setTelemetry((prev) => ({
        ...prev,
        isCooking: false,
        plateTempC: 264,
        contactorClosed: false,
        thermalCutoffTripped: true,
        faultState: 'Independent thermal cutoff tripped at 264°C (>260°C limit).',
      }));
    } else if (faultType === 'overcurrent') {
      setTelemetry((prev) => ({
        ...prev,
        isCooking: false,
        contactorClosed: false,
        fuseIntact: false,
        faultState: 'Overcurrent protection (>30A short condition). DC contactor opened & fuse isolated.',
      }));
    } else {
      setActiveBattery((prev) => ({ ...prev, cellTempC: 56.2 }));
      setTelemetry((prev) => ({
        ...prev,
        isCooking: false,
        contactorClosed: false,
        bmsNominal: false,
        faultState: 'BMS cell temperature limit exceeded (56.2°C > 55°C). Output disconnected.',
      }));
    }
  };

  const handleClearFault = () => {
    setActiveBattery((prev) => ({ ...prev, cellTempC: 28.0 }));
    setTelemetry((prev) => ({
      ...prev,
      plateTempC: Math.min(prev.plateTempC, 85),
      faultState: null,
      fuseIntact: true,
      bmsNominal: true,
      thermalCutoffTripped: false,
      contactorClosed: activeBattery.lockedInCooker,
    }));
  };

  // Station controls
  const handleTogglePowerSource = (stationId: string) => {
    setStations((prev) =>
      prev.map((s) =>
        s.id === stationId
          ? {
              ...s,
              powerSource: s.powerSource === 'REG Grid' ? 'Solar + Grid Hybrid' : 'REG Grid',
            }
          : s
      )
    );
  };

  const handleSimulateChargingTick = (stationId: string) => {
    setStations((prev) =>
      prev.map((s) => {
        if (s.id !== stationId) return s;
        return {
          ...s,
          slots: s.slots.map((slot) => {
            if (slot.status !== 'charging') return slot;
            const nextSoc = Math.min(100, slot.socPercent + 15);
            const isNowReady = nextSoc >= 100;
            return {
              ...slot,
              socPercent: nextSoc,
              status: isNowReady ? 'ready' : 'charging',
              chargerCurrentA: isNowReady ? 0 : slot.chargerCurrentA,
              tempC: isNowReady ? 27.0 : Math.max(29, slot.tempC - 1.2),
            };
          }),
        };
      })
    );
    showToast('Station charging cycle advanced (+15% SoC).');
  };

  const handleToggleSlotFault = (stationId: string, slotNumber: number) => {
    setStations((prev) =>
      prev.map((s) => {
        if (s.id !== stationId) return s;
        return {
          ...s,
          slots: s.slots.map((slot) => {
            if (slot.slotNumber !== slotNumber) return slot;
            if (slot.status === 'fault') {
              const nextStatus = slot.socPercent >= 100 ? 'ready' : 'charging';
              return {
                ...slot,
                status: nextStatus,
                tempC: 28.5,
                chargerCurrentA: nextStatus === 'charging' ? 4.0 : 0,
                faultReason: null,
              };
            }
            return {
              ...slot,
              status: 'fault',
              chargerCurrentA: 0,
              tempC: 47.5,
              faultReason: 'Manual isolation test · Charger relay open',
            };
          }),
        };
      })
    );
  };

  const handleOpenSwapForSlot = (stationId: string, slot: StationSlot) => {
    setSwapPreselectStationId(stationId);
    setSwapPreselectSlot(slot);
    setSwapModalOpen(true);
  };

  const handleCompleteSwap = (params: {
    stationId: string;
    issuedSlotNumber: number;
    customerName: string;
    customerType: 'Household' | 'Food Vendor' | 'Student' | 'Small Restaurant';
    customerQrId: string;
    plan: PaymentPlan;
    channel: PaymentChannel;
    amountRwf: number;
  }) => {
    const station = stations.find((s) => s.id === params.stationId);
    const issuedSlot = station?.slots.find((sl) => sl.slotNumber === params.issuedSlotNumber);
    const emptySlot = station?.slots.find((sl) => sl.status === 'empty');
    if (!station || !issuedSlot || !emptySlot || !issuedSlot.batteryId) return;

    const newBatterySpec =
      BATTERY_SPECS.find((b) => b.id === issuedSlot.specId) ?? activeBattery.spec;

    const returnedId = activeBattery.batteryId;
    const returnedSoc = Math.round(activeBattery.socPercent);
    const issuedId = issuedSlot.batteryId;

    // 1. Update Station Slots: move depleted pack into empty slot (starts charging), free up issued slot
    setStations((prev) =>
      prev.map((s) => {
        if (s.id !== station.id) return s;
        return {
          ...s,
          slots: s.slots.map((slot) => {
            if (slot.slotNumber === issuedSlot.slotNumber) {
              return {
                slotNumber: slot.slotNumber,
                status: 'empty',
                batteryId: null,
                specId: null,
                socPercent: 0,
                tempC: 24.5,
                chargerCurrentA: 0,
                cycleCount: 0,
                sohPercent: 0,
                faultReason: null,
              };
            }
            if (slot.slotNumber === emptySlot.slotNumber) {
              return {
                slotNumber: slot.slotNumber,
                status: 'charging',
                batteryId: returnedId,
                specId: activeBattery.spec.id,
                socPercent: returnedSoc,
                tempC: activeBattery.cellTempC,
                chargerCurrentA: 4.4,
                cycleCount: activeBattery.cycleCount + 1,
                sohPercent: 99.1,
                faultReason: null,
              };
            }
            return slot;
          }),
        };
      })
    );

    // 2. Equip fresh 100% battery into Amashyiga Cooker Bench
    setActiveBattery({
      batteryId: issuedId,
      spec: newBatterySpec,
      socPercent: 100,
      cellTempC: issuedSlot.tempC,
      lockedInCooker: true,
      cycleCount: issuedSlot.cycleCount,
    });
    setTelemetry((prev) => ({
      ...prev,
      isCooking: false,
      elapsedMinutes: 0,
      energyConsumedWh: 0,
      contactorClosed: true,
      faultState: null,
      fuseIntact: true,
      bmsNominal: true,
      thermalCutoffTripped: false,
    }));

    // 3. Log transaction in Kigali Pilot Ledger
    const energyDelivered = Math.round(
      ((100 - returnedSoc) / 100) * activeBattery.spec.energyWh
    );
    const now = new Date();
    const timestamp = `2026-11-24 ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const newTx: ExchangeTransaction = {
      id: `TX-KGL-${2049 + transactions.length}`,
      timestamp,
      stationId: station.id,
      stationName: station.name,
      customerName: params.customerName,
      customerType: params.customerType,
      customerQrId: params.customerQrId,
      returnedBatteryId: returnedId,
      returnedSocPercent: returnedSoc,
      issuedBatteryId: issuedId,
      energyDeliveredWh: energyDelivered,
      plan: params.plan,
      channel: params.channel,
      amountRwf: params.amountRwf,
      status: 'Completed',
    };

    setTransactions((prev) => [newTx, ...prev]);
    showToast(`Swapped ${returnedId} for ${issuedId} (100% SoC) at ${station.name}.`);
  };

  const handleToggleDeliverable = (phaseNum: number, deliverableId: string) => {
    setRoadmap((prev) =>
      prev.map((phase) =>
        phase.phase === phaseNum
          ? {
              ...phase,
              deliverables: phase.deliverables.map((d) =>
                d.id === deliverableId ? { ...d, done: !d.done } : d
              ),
            }
          : phase
      )
    );
  };

  const handleToggleRiskVerified = (riskId: string) => {
    setRisks((prev) =>
      prev.map((r) => (r.id === riskId ? { ...r, verified: !r.verified } : r))
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('cooker');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            PBCS Amashyiga
          </a>

          {/* Zone 2: 4 concise single-line navigation tabs */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {[
              { id: 'cooker', label: 'Cooker Bench' },
              { id: 'stations', label: 'Exchange Stations' },
              { id: 'lab', label: 'Battery Lab' },
              { id: 'blueprints', label: 'Blueprints' },
              { id: 'ledger', label: 'Pilot Ledger' },
            ].map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as ActiveTab)}
                  className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-teal-700 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSwapPreselectStationId(undefined);
                setSwapPreselectSlot(null);
                setSwapModalOpen(true);
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Swap Battery
            </button>
          </div>
        </div>

        {/* Mobile Secondary Tab Bar */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {[
            { id: 'cooker', label: 'Cooker Bench' },
            { id: 'stations', label: 'Stations' },
            { id: 'lab', label: 'Battery Lab' },
            { id: 'blueprints', label: 'Blueprints' },
            { id: 'ledger', label: 'Pilot Ledger' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id as ActiveTab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'cooker' && (
          <CookerBench
            battery={activeBattery}
            allSpecs={BATTERY_SPECS}
            telemetry={telemetry}
            selectedPreset={selectedPreset}
            selectedCookware={selectedCookware}
            simSpeed={simSpeed}
            onSelectPreset={handleSelectPreset}
            onSelectCookware={setSelectedCookware}
            onSelectSpec={handleSelectSpec}
            onChangeWatts={(w) => setTelemetry((p) => ({ ...p, powerWatts: w }))}
            onChangeSimSpeed={setSimSpeed}
            onToggleCooking={handleToggleCooking}
            onResetSession={handleResetSession}
            onToggleBatteryLock={handleToggleBatteryLock}
            onInjectFault={handleInjectFault}
            onClearFault={handleClearFault}
            onOpenSwapModal={() => {
              setSwapPreselectStationId(undefined);
              setSwapPreselectSlot(null);
              setSwapModalOpen(true);
            }}
          />
        )}

        {activeTab === 'stations' && (
          <ExchangeStations
            stations={stations}
            activeBattery={activeBattery}
            solarIrradiancePct={solarIrradiancePct}
            onChangeSolarIrradiance={setSolarIrradiancePct}
            onTogglePowerSource={handleTogglePowerSource}
            onSimulateChargingTick={handleSimulateChargingTick}
            onToggleSlotFault={handleToggleSlotFault}
            onInitiateSwapAtSlot={handleOpenSwapForSlot}
          />
        )}

        {activeTab === 'lab' && (
          <BatteryEngineeringLab
            activeSpecId={activeBattery.spec.id}
            onApplySpecToBench={(spec) => {
              handleSelectSpec(spec);
              setActiveTab('cooker');
            }}
          />
        )}

        {activeTab === 'blueprints' && (
          <EngineeringBlueprints
            battery={activeBattery}
            telemetry={telemetry}
            stations={stations}
            solarIrradiancePct={solarIrradiancePct}
            onChangeSolarIrradiance={setSolarIrradiancePct}
            onOpenSwapModal={() => {
              setSwapPreselectStationId(undefined);
              setSwapPreselectSlot(null);
              setSwapModalOpen(true);
            }}
            onJumpToTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'ledger' && (
          <PilotLedger
            transactions={transactions}
            roadmap={roadmap}
            risks={risks}
            onToggleDeliverable={handleToggleDeliverable}
            onToggleRiskVerified={handleToggleRiskVerified}
            onOpenSwapModal={() => {
              setSwapPreselectStationId(undefined);
              setSwapPreselectSlot(null);
              setSwapModalOpen(true);
            }}
          />
        )}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>PBCS — Portable Battery Cooking System (Amashyiga) · Kigali, Rwanda Pilot Prototype</span>
          <span>Cook Smart. Live Clean. Build a Greener Future.</span>
        </div>
      </footer>

      {/* Swap Modal */}
      <SwapModal
        isOpen={swapModalOpen}
        stations={stations}
        activeBattery={activeBattery}
        preselectedStationId={swapPreselectStationId}
        preselectedSlot={swapPreselectSlot}
        onClose={() => setSwapModalOpen(false)}
        onCompleteSwap={handleCompleteSwap}
      />

      {/* Action Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg border border-slate-700"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;
