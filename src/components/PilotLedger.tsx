import React, { useState } from 'react';
import {
  ExchangeTransaction,
  PaymentChannel,
  PaymentPlan,
  RiskItem,
  RoadmapPhase,
} from '../data/pbcsData';
import {
  CheckCircle2,
  Download,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

interface PilotLedgerProps {
  transactions: ExchangeTransaction[];
  roadmap: RoadmapPhase[];
  risks: RiskItem[];
  onToggleDeliverable: (phaseNum: number, deliverableId: string) => void;
  onToggleRiskVerified: (riskId: string) => void;
  onOpenSwapModal: () => void;
}

export const PilotLedger: React.FC<PilotLedgerProps> = ({
  transactions,
  roadmap,
  risks,
  onToggleDeliverable,
  onToggleRiskVerified,
  onOpenSwapModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<'ALL' | PaymentChannel>('ALL');
  const [planFilter, setPlanFilter] = useState<'ALL' | PaymentPlan>('ALL');
  const [activeSubView, setActiveSubView] = useState<'ledger' | 'roadmap' | 'safety'>('ledger');

  const filteredTx = transactions.filter((tx) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      tx.customerName.toLowerCase().includes(q) ||
      tx.customerQrId.toLowerCase().includes(q) ||
      tx.issuedBatteryId.toLowerCase().includes(q) ||
      tx.returnedBatteryId.toLowerCase().includes(q) ||
      tx.stationName.toLowerCase().includes(q);
    const matchesChannel = channelFilter === 'ALL' || tx.channel === channelFilter;
    const matchesPlan = planFilter === 'ALL' || tx.plan === planFilter;
    return matchesSearch && matchesChannel && matchesPlan;
  });

  const totalRwf = transactions.reduce((sum, tx) => sum + tx.amountRwf, 0);
  const totalWh = transactions.reduce((sum, tx) => sum + tx.energyDeliveredWh, 0);

  const exportCsv = () => {
    const headers = [
      'Transaction ID',
      'Timestamp',
      'Station',
      'Customer',
      'Segment',
      'QR ID',
      'Returned Pack',
      'Issued Pack',
      'Energy Wh',
      'Plan',
      'Channel',
      'Amount RWF',
      'Status',
    ];
    const rows = filteredTx.map((t) => [
      t.id,
      t.timestamp,
      t.stationName,
      t.customerName,
      t.customerType,
      t.customerQrId,
      t.returnedBatteryId,
      t.issuedBatteryId,
      t.energyDeliveredWh,
      t.plan,
      t.channel,
      t.amountRwf,
      t.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${v}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pbcs-kigali-pilot-ledger.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wide text-teal-700 mb-1.5">
            Digital Platform · Customer Registry, Payments &amp; Phase 1–7 Governance
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Kigali Pilot Operations &amp; Compliance Ledger
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Track customer QR identities, battery lifetime cycles, MTN MoMo / Airtel Money collections, development milestones, and IEC safety compliance checks.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 shrink-0">
          {[
            { id: 'ledger', label: 'Exchange Ledger' },
            { id: 'roadmap', label: 'Project Tree 01–10' },
            { id: 'safety', label: 'Safety & Risks' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubView(tab.id as 'ledger' | 'roadmap' | 'safety')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeSubView === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Subview 1: Exchange & Mobile Money Ledger */}
      {activeSubView === 'ledger' && (
        <div className="space-y-5">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono tabular-nums">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-sans text-slate-500">Logged Exchanges</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{transactions.length}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-sans text-slate-500">Energy Dispatched</div>
              <div className="text-2xl font-bold text-teal-700 mt-1">
                {(totalWh / 1000).toFixed(2)} <span className="text-xs font-normal text-slate-500">kWh</span>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-sans text-slate-500">Pilot Collections</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {totalRwf.toLocaleString()} <span className="text-xs font-normal text-slate-500">RWF</span>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-sans text-slate-500">Faults Flagged</div>
              <div className="text-2xl font-bold text-amber-700 mt-1">
                {transactions.filter((t) => t.status === 'Fault Flagged').length}
              </div>
            </div>
          </div>

          {/* Search, Filter & Action Toolbar */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
                <div className="relative flex-1 max-w-xs">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search customer, QR ID, or battery..."
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <select
                  value={channelFilter}
                  onChange={(e) => setChannelFilter(e.target.value as 'ALL' | PaymentChannel)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
                >
                  <option value="ALL">All Channels</option>
                  <option value="MTN MoMo">MTN MoMo</option>
                  <option value="Airtel Money">Airtel Money</option>
                  <option value="Subscription Pass">Subscription Pass</option>
                  <option value="Deposit Ledger">Deposit Ledger</option>
                </select>

                <select
                  value={planFilter}
                  onChange={(e) => setPlanFilter(e.target.value as 'ALL' | PaymentPlan)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
                >
                  <option value="ALL">All Plans</option>
                  <option value="Pay per Exchange">Pay per Exchange</option>
                  <option value="Monthly Subscription">Monthly Subscription</option>
                  <option value="Battery Deposit">Battery Deposit</option>
                  <option value="Household Package">Household Package</option>
                </select>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={onOpenSwapModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Log Exchange
                </button>
              </div>
            </div>

            {filteredTx.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-800">No matching exchange records</p>
                <p className="text-xs text-slate-500">
                  Clear your search filters or log a new battery exchange transaction.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                      <th className="py-3 px-4">TX / Time</th>
                      <th className="py-3 px-4">Customer &amp; QR ID</th>
                      <th className="py-3 px-4">Station</th>
                      <th className="py-3 px-4">Battery Swap</th>
                      <th className="py-3 px-4 text-right">Energy</th>
                      <th className="py-3 px-4">Plan &amp; Channel</th>
                      <th className="py-3 px-4 text-right">Fee (RWF)</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTx.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-mono">
                          <div className="font-semibold text-slate-900">{tx.id}</div>
                          <div className="text-[11px] text-slate-500">{tx.timestamp}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{tx.customerName}</div>
                          <div className="text-[11px] text-slate-500">
                            {tx.customerType} · <span className="font-mono">{tx.customerQrId}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{tx.stationName}</td>
                        <td className="py-3 px-4 font-mono">
                          <div className="text-slate-500">In: {tx.returnedBatteryId} ({tx.returnedSocPercent}%)</div>
                          <div className="font-semibold text-teal-800">Out: {tx.issuedBatteryId}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                          {tx.energyDeliveredWh} Wh
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{tx.plan}</div>
                          <div className="text-[11px] text-slate-500">{tx.channel}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {tx.amountRwf > 0 ? `${tx.amountRwf.toLocaleString()}` : 'Included'}
                        </td>
                        <td className="py-3 px-4">
                          {tx.status === 'Completed' ? (
                            <span className="inline-flex items-center gap-1 font-medium text-teal-800">
                              <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                              Completed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                              Fault Flagged
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subview 2: Phases 1-7 Roadmap */}
      {activeSubView === 'roadmap' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {roadmap.map((phase) => {
            const doneCount = phase.deliverables.filter((d) => d.done).length;
            return (
              <div
                key={phase.phase}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h2 className="text-base font-bold text-slate-900">{phase.title}</h2>
                    <span className="text-xs font-mono text-slate-500">
                      {doneCount}/{phase.deliverables.length} done
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {phase.deliverables.map((item) => (
                      <label
                        key={item.id}
                        className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() => onToggleDeliverable(phase.phase, item.id)}
                          className="mt-0.5 w-4 h-4 accent-teal-700 rounded cursor-pointer shrink-0"
                        />
                        <span className={item.done ? 'line-through text-slate-400' : 'text-slate-800'}>
                          {item.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Stage Status</span>
                  <span
                    className={`font-semibold ${
                      doneCount === phase.deliverables.length
                        ? 'text-teal-700'
                        : doneCount > 0
                        ? 'text-amber-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {doneCount === phase.deliverables.length
                      ? 'Completed'
                      : doneCount > 0
                      ? 'In Progress'
                      : 'Planned'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Subview 3: Safety Standards & Risk Matrix */}
      {activeSubView === 'safety' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Engineering Risk Register &amp; Laboratory Compliance Gate
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              No Amashyiga cooker or battery pack enters Kigali household distribution prior to IEC 60335, IEC 62133-2, and UN 38.3 verification.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {risks.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 text-sm">{item.risk}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono text-slate-500">{item.standardRef}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span
                      className={`font-semibold ${
                        item.severity === 'High' ? 'text-rose-700' : 'text-amber-700'
                      }`}
                    >
                      {item.severity} Priority
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.mitigation}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleRiskVerified(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    item.verified
                      ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {item.verified ? (
                    <>
                      <ShieldCheck className="w-4 h-4 text-teal-700" />
                      Bench Verified
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-4 h-4 text-amber-600" />
                      Mark Verified
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
