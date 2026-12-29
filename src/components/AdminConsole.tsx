import { Flag, RotateCcw, ShieldCheck } from 'lucide-react';
import { GOVERNMENT_SCHEMES } from '../data/schemes';
import type { AgentLog, CropScanReport, Language, MarketListing } from '../types';

interface AdminConsoleProps {
  language: Language;
  agentLogs: AgentLog[];
  cropScans: CropScanReport[];
  listings: MarketListing[];
  onToggleFlagLog: (taskId: string) => void;
  onToggleFlagScan: (scanId: string) => void;
  onResetDemoData: () => void;
}

export function AdminConsole({
  language,
  agentLogs,
  cropScans,
  listings,
  onToggleFlagLog,
  onToggleFlagScan,
  onResetDemoData,
}: AdminConsoleProps) {
  const te = language === 'te';

  const completedCount = agentLogs.filter((l) => l.status === 'completed').length;
  const flaggedCount = agentLogs.filter((l) => l.flagged).length + cropScans.filter((s) => s.flagged).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#166534]">
            {te ? 'అడ్మినిస్ట్రేటర్ · మల్టీ-ఏజెంట్ పర్యవేక్షణ' : 'Administrator & Oversight Console'}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#0a2917]">
            {te ? 'ఏజెంట్ల పనితీరు మరియు భద్రత పర్యవేక్షణ' : 'Multi-Agent Activity & System Monitor'}
          </h1>
          <p className="mt-1 text-sm text-[#3f5a49]">
            Monitor real backend executions across all 11 AgriMitra AI agents, crop scans, marketplace listings, and flagged outputs.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDemoData}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#cfe5d2] text-[#113b22] text-xs font-semibold hover:bg-[#f4faf5] cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset DEMO DATA</span>
        </button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Crop Scans Recorded', value: cropScans.length },
          { label: 'Marketplace Listings', value: listings.length },
          { label: 'Verified Schemes in KB', value: GOVERNMENT_SCHEMES.length },
          { label: 'Completed Agent Runs', value: completedCount },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-[#dceee0] rounded-2xl p-5">
            <p className="text-xs font-medium text-[#4b6352]">{stat.label}</p>
            <p className="mt-1 text-2xl font-bold text-[#0a2917] tabular-nums">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* 11-Agent Execution Ledger */}
      <div className="bg-white border border-[#dceee0] rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[#ebf4ec] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#166534]" />
            <h2 className="text-base font-bold text-[#0a2917]">Agent Execution Log</h2>
          </div>
          <span className="text-xs text-[#4b6352] tabular-nums">{flaggedCount} flagged for review</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f4faf5] text-[#365140] border-b border-[#e1efe3]">
              <tr>
                <th className="py-3 px-4 font-semibold">Agent</th>
                <th className="py-3 px-4 font-semibold">Responsibility</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Result Summary</th>
                <th className="py-3 px-4 font-semibold text-right">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ebf4ec]">
              {agentLogs.slice(0, 22).map((log) => (
                <tr key={log.taskId} className={log.flagged ? 'bg-[#fffbeb]' : 'hover:bg-[#f8faf8]'}>
                  <td className="py-3 px-4 font-semibold text-[#0a2917] whitespace-nowrap">{log.agentName}</td>
                  <td className="py-3 px-4 text-[#4b6352] max-w-[220px] truncate">{log.responsibility}</td>
                  <td className="py-3 px-4 whitespace-nowrap capitalize font-semibold">
                    <span
                      className={
                        log.status === 'completed'
                          ? 'text-[#15803d]'
                          : log.status === 'failed'
                            ? 'text-[#991b1b]'
                            : log.status === 'needs-verification'
                              ? 'text-[#a16207]'
                              : 'text-[#4b6352]'
                      }
                    >
                      {log.status.replace('-', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#2f4938] max-w-[280px] truncate">{log.resultSummary}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onToggleFlagLog(log.taskId)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        log.flagged
                          ? 'bg-[#fef08a] text-[#78350f]'
                          : 'bg-[#f4faf5] text-[#365140] hover:bg-[#e7f6ea]'
                      }`}
                    >
                      <Flag className="w-3 h-3" />
                      <span>{log.flagged ? 'Flagged' : 'Flag'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Crop Scan Audit */}
      <div className="bg-white border border-[#dceee0] rounded-2xl p-5">
        <h2 className="text-base font-bold text-[#0a2917] mb-3">Crop Scan Audit</h2>
        <div className="divide-y divide-[#ebf4ec]">
          {cropScans.map((scan) => (
            <div key={scan.scanId} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0a2917]">
                  {scan.isDemo ? 'DEMO DATA · ' : ''}
                  {scan.cropName} — {scan.diagnosis.possibleDisease}
                </p>
                <p className="text-[11px] text-[#4b6352]">
                  {scan.location} · Confidence: {scan.diagnosis.confidenceLevel} · {new Date(scan.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleFlagScan(scan.scanId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  scan.flagged ? 'bg-[#fef08a] text-[#78350f]' : 'bg-[#f4faf5] text-[#14532d]'
                }`}
              >
                {scan.flagged ? 'Flagged for Review' : 'Flag Output'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
