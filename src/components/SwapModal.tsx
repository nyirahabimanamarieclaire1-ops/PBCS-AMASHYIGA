import React, { useState } from 'react';
import {
  BATTERY_SPECS,
  ExchangeStation,
  PaymentChannel,
  PaymentPlan,
  StationSlot,
} from '../data/pbcsData';
import { ActiveBatteryState } from './CookerBench';
import { ArrowLeftRight, X } from 'lucide-react';

interface SwapModalProps {
  isOpen: boolean;
  stations: ExchangeStation[];
  activeBattery: ActiveBatteryState;
  preselectedStationId?: string;
  preselectedSlot?: StationSlot | null;
  onClose: () => void;
  onCompleteSwap: (params: {
    stationId: string;
    issuedSlotNumber: number;
    customerName: string;
    customerType: 'Household' | 'Food Vendor' | 'Student' | 'Small Restaurant';
    customerQrId: string;
    plan: PaymentPlan;
    channel: PaymentChannel;
    amountRwf: number;
  }) => void;
}

const PLAN_PRICING: Record<PaymentPlan, number> = {
  'Pay per Exchange': 450,
  'Monthly Subscription': 0,
  'Battery Deposit': 400,
  'Household Package': 480,
};

export const SwapModal: React.FC<SwapModalProps> = ({
  isOpen,
  stations,
  activeBattery,
  preselectedStationId,
  preselectedSlot,
  onClose,
  onCompleteSwap,
}) => {
  const defaultStation =
    stations.find((s) => s.id === preselectedStationId) ??
    stations.find((s) => s.slots.some((sl) => sl.status === 'ready') && s.slots.some((sl) => sl.status === 'empty')) ??
    stations[0];

  const [stationId, setStationId] = useState<string>(defaultStation.id);
  const currentStation = stations.find((s) => s.id === stationId) ?? stations[0];

  const readySlots = currentStation.slots.filter((s) => s.status === 'ready');
  const hasEmptySlot = currentStation.slots.some((s) => s.status === 'empty');

  const [selectedSlotNum, setSelectedSlotNum] = useState<number>(
    preselectedSlot?.slotNumber ?? readySlots[0]?.slotNumber ?? 1
  );
  const [customerName, setCustomerName] = useState('Mutoni Aline');
  const [customerType, setCustomerType] = useState<'Household' | 'Food Vendor' | 'Student' | 'Small Restaurant'>('Household');
  const [customerQrId, setCustomerQrId] = useState('PBCS-USR-0241');
  const [plan, setPlan] = useState<PaymentPlan>('Pay per Exchange');
  const [channel, setChannel] = useState<PaymentChannel>('MTN MoMo');

  if (!isOpen) return null;

  const chosenSlot = readySlots.find((s) => s.slotNumber === selectedSlotNum) ?? readySlots[0];
  const amountRwf = PLAN_PRICING[plan];
  const canSwap = Boolean(chosenSlot) && hasEmptySlot && customerName.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSwap || !chosenSlot) return;
    onCompleteSwap({
      stationId: currentStation.id,
      issuedSlotNumber: chosenSlot.slotNumber,
      customerName: customerName.trim(),
      customerType,
      customerQrId: customerQrId.trim() || 'PBCS-USR-NEW',
      plan,
      channel: plan === 'Monthly Subscription' ? 'Subscription Pass' : channel,
      amountRwf,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="swap-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-teal-700" />
            <h2 id="swap-modal-title" className="text-base font-bold text-slate-900">
              Execute Kigali Battery Exchange
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-sm">
          {/* Returning Pack Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex items-center justify-between text-xs">
            <div>
              <div className="text-slate-500">Returning from Amashyiga Cooker</div>
              <div className="font-mono font-bold text-slate-900 mt-0.5">
                {activeBattery.batteryId} · {activeBattery.spec.energyWh}Wh
              </div>
            </div>
            <div className="text-right font-mono">
              <div className="text-slate-500">Current SoC</div>
              <div className="font-bold text-amber-700 mt-0.5">{activeBattery.socPercent.toFixed(0)}%</div>
            </div>
          </div>

          {/* Station & Ready Bay */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kigali Exchange Station
              </label>
              <select
                value={currentStation.id}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setStationId(nextId);
                  const nextStation = stations.find((s) => s.id === nextId);
                  const firstReady = nextStation?.slots.find((sl) => sl.status === 'ready');
                  if (firstReady) setSelectedSlotNum(firstReady.slotNumber);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {stations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Charged Replacement Pack
              </label>
              <select
                value={chosenSlot?.slotNumber ?? ''}
                onChange={(e) => setSelectedSlotNum(Number(e.target.value))}
                disabled={readySlots.length === 0}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white font-mono"
              >
                {readySlots.length === 0 ? (
                  <option value="">No 100% ready packs</option>
                ) : (
                  readySlots.map((sl) => {
                    const spec = BATTERY_SPECS.find((b) => b.id === sl.specId);
                    return (
                      <option key={sl.slotNumber} value={sl.slotNumber}>
                        Bay 0{sl.slotNumber} · {sl.batteryId} ({spec?.energyWh}Wh)
                      </option>
                    );
                  })
                )}
              </select>
            </div>
          </div>

          {!hasEmptySlot && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              This station has no empty receiving bay to accept your depleted battery. Select another station.
            </p>
          )}

          {/* Customer Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Customer Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Segment
              </label>
              <select
                value={customerType}
                onChange={(e) =>
                  setCustomerType(
                    e.target.value as 'Household' | 'Food Vendor' | 'Student' | 'Small Restaurant'
                  )
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                <option value="Household">Household</option>
                <option value="Food Vendor">Food Vendor</option>
                <option value="Student">Student</option>
                <option value="Small Restaurant">Small Restaurant</option>
              </select>
            </div>
          </div>

          {/* Payment Plan & Channel */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                QR Customer ID
              </label>
              <input
                type="text"
                value={customerQrId}
                onChange={(e) => setCustomerQrId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Service Model
              </label>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value as PaymentPlan)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                <option value="Pay per Exchange">Pay per Exchange</option>
                <option value="Monthly Subscription">Monthly Subscription</option>
                <option value="Battery Deposit">Battery Deposit</option>
                <option value="Household Package">Household Package</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Payment Channel
              </label>
              <select
                value={plan === 'Monthly Subscription' ? 'Subscription Pass' : channel}
                onChange={(e) => setChannel(e.target.value as PaymentChannel)}
                disabled={plan === 'Monthly Subscription'}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white disabled:bg-slate-100"
              >
                <option value="MTN MoMo">MTN MoMo</option>
                <option value="Airtel Money">Airtel Money</option>
                <option value="Deposit Ledger">Deposit Ledger</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <div className="text-xs">
              <span className="text-slate-500">Exchange Fee: </span>
              <span className="font-mono font-bold text-slate-900 text-sm">
                {amountRwf > 0 ? `${amountRwf.toLocaleString()} RWF` : 'Included in Subscription'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canSwap}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 rounded-lg transition-colors"
              >
                Confirm Swap &amp; Load Pack
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
