import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Check, CheckCircle, Copy } from 'lucide-react';
import {
  Area, CartesianGrid, ComposedChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  CHANNELS, TARGET_CAC, TARGET_ROAS, detectAnomalies, formatMoney, formatPercent, meetingSummary, summarize,
  type ChannelFilter, type DailyPoint, type RangeDays, type Status,
} from '@/lib/demo/executiveDashboard';

const RANGES: RangeDays[] = [7, 30, 90];

const STATUS: Record<Status, { label: string; dot: string }> = {
  on_track: { label: 'On track', dot: 'bg-green-500' },
  watch: { label: 'Watch', dot: 'bg-amber-500' },
  action: { label: 'Action needed', dot: 'bg-red-500' },
};

const TONE = { good: 'text-green-700', warn: 'text-amber-700', bad: 'text-red-600' } as const;
type Tone = keyof typeof TONE;

function dayLabel(daysAgo: number) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function Kpi({ label, value, note, tone, data, metric }: {
  label: string; value: string; note: string; tone: Tone; data: DailyPoint[]; metric: keyof DailyPoint;
}) {
  return (
    <div className="bg-[#f8f7f5] p-4 rounded-sm">
      <p className="text-xs text-[#6a6a6a] mb-1">{label}</p>
      <p className="text-2xl sm:text-3xl font-heading text-[#1a1a1a]">{value}</p>
      <p className={`text-xs ${TONE[tone]}`}>{note}</p>
      <div className="h-8 mt-2" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <Line type="monotone" dataKey={metric} stroke="#8b7355" strokeWidth={1.5} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function ExecutiveDashboardDemo() {
  const [params, setParams] = useSearchParams();
  const [copied, setCopied] = useState(false);

  const rangeParam = Number(params.get('range'));
  const range: RangeDays = RANGES.includes(rangeParam as RangeDays) ? (rangeParam as RangeDays) : 30;
  const channelParam = params.get('channel');
  const channel: ChannelFilter = CHANNELS.some((c) => c.id === channelParam) ? (channelParam as ChannelFilter) : 'all';

  const update = (key: string, value: string | null) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === null) next.delete(key);
      else next.set(key, value);
      return next;
    }, { replace: true, preventScrollReset: true });

  const summary = useMemo(() => summarize(range, channel), [range, channel]);
  const alerts = useMemo(() => detectAnomalies(), []);
  const scope = channel === 'all' ? 'All channels' : CHANNELS.find((c) => c.id === channel)!.name;
  const text = meetingSummary(summary, scope, alerts);
  const { current, previous } = summary;

  const chartData = summary.daily.map((d) => ({ ...d, label: dayLabel(d.daysAgo), leads: Math.round(d.leads * 10) / 10 }));
  const leadChange = current.leads / previous.leads - 1;
  const pipelineChange = current.pipeline / previous.pipeline - 1;
  const roasGap = current.roas - TARGET_ROAS;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="bg-white rounded-sm border border-[#e5e5e0] shadow-sm" data-testid="executive-dashboard-demo">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#e5e5e0]">
        <div>
          <p className="font-heading text-xl text-[#1a1a1a]">Marketing Command Center</p>
          <p className="text-xs text-[#6a6a6a]">
            {scope} · last {range} days · <span className="text-[#8b7355]">Sample data</span>
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[#f8f7f5] border border-[#e5e5e0] rounded-sm p-1" role="group" aria-label="Date range">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={r === range}
              onClick={() => update('range', String(r))}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors ${
                r === range ? 'bg-[#1a1a1a] text-white' : 'text-[#4a4a4a] hover:bg-white'
              }`}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <Kpi label="Total Spend" value={formatMoney(current.spend)} data={summary.daily} metric="spend"
            note={`${Math.round(summary.budgetUsed * 100)}% of budget`} tone={summary.budgetUsed > 1.02 ? 'bad' : 'good'} />
          <Kpi label="Total Leads" value={Math.round(current.leads).toLocaleString('en-US')} data={summary.daily} metric="leads"
            note={`${formatPercent(leadChange)} vs previous ${range} days`} tone={leadChange >= 0 ? 'good' : 'bad'} />
          <Kpi label="Pipeline" value={formatMoney(current.pipeline)} data={summary.daily} metric="pipeline"
            note={`${formatPercent(pipelineChange)} vs previous ${range} days`} tone={pipelineChange >= 0 ? 'good' : 'bad'} />
          <Kpi label="Blended CAC" value={formatMoney(current.cac)} data={summary.daily} metric="cac"
            note={`Target ${formatMoney(TARGET_CAC)} ${current.cac <= TARGET_CAC ? '✓' : '— above'}`}
            tone={current.cac <= TARGET_CAC ? 'good' : current.cac <= TARGET_CAC * 1.2 ? 'warn' : 'bad'} />
          <Kpi label="Blended ROAS" value={`${current.roas.toFixed(1)}x`} data={summary.daily} metric="roas"
            note={`${roasGap >= 0 ? '+' : '−'}${Math.abs(roasGap).toFixed(1)}x vs ${TARGET_ROAS.toFixed(1)}x target`}
            tone={roasGap >= 0 ? 'good' : roasGap >= -0.5 ? 'warn' : 'bad'} />
        </div>

        {/* Alerts */}
        {alerts.length ? (
          alerts.map((a) => (
            <div key={a.channel} className="bg-amber-50 border border-amber-200 rounded-sm p-4 flex flex-wrap items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
              <div className="flex-1 min-w-[200px]">
                <p className="text-sm text-amber-800 font-medium">
                  {a.name} cost per lead is {formatPercent(a.change)} vs its 7-day average
                </p>
                <p className="text-xs text-amber-700 mt-1">Creative fatigue likely — consider refreshing ad creatives</p>
              </div>
              <button type="button" onClick={() => update('channel', a.channel)}
                className="text-xs font-medium text-amber-800 border border-amber-300 px-3 py-1.5 rounded-sm hover:bg-amber-100 transition-colors">
                View {a.name}
              </button>
            </div>
          ))
        ) : (
          <div className="bg-green-50 border border-green-200 rounded-sm p-4 flex items-center gap-3 text-sm text-green-800">
            <CheckCircle className="w-5 h-5" /> No anomalies flagged
          </div>
        )}

        {/* Trend */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-medium text-[#6a6a6a] uppercase tracking-wide">Spend & Leads Trend</h3>
            <div className="flex items-center gap-4 text-xs text-[#6a6a6a]">
              <span className="flex items-center gap-2"><span className="w-3 h-2 bg-[#d9cdbd] rounded-sm" /> Spend</span>
              <span className="flex items-center gap-2"><span className="w-3 h-0.5 bg-[#1a1a1a]" /> Leads</span>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#f0f0eb" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6a6a6a' }} tickLine={false} axisLine={{ stroke: '#e5e5e0' }}
                  interval="preserveStartEnd" minTickGap={30} />
                <YAxis yAxisId="spend" tick={{ fontSize: 11, fill: '#6a6a6a' }} tickLine={false} axisLine={false} width={48}
                  tickFormatter={(v: number) => formatMoney(v)} />
                <YAxis yAxisId="leads" orientation="right" tick={{ fontSize: 11, fill: '#6a6a6a' }} tickLine={false} axisLine={false} width={32} />
                <Tooltip
                  contentStyle={{ borderRadius: 2, border: '1px solid #e5e5e0', fontSize: 12 }}
                  formatter={(v: number, name: string) => (name === 'Spend' ? formatMoney(v) : v.toFixed(1))}
                />
                <Area yAxisId="spend" type="monotone" dataKey="spend" name="Spend" stroke="#8b7355" fill="#d9cdbd" fillOpacity={0.6} isAnimationActive={false} />
                <Line yAxisId="leads" type="monotone" dataKey="leads" name="Leads" stroke="#1a1a1a" strokeWidth={1.5} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Channel health */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-medium text-[#6a6a6a] uppercase tracking-wide">Channel Health</h3>
            {channel === 'all' ? (
              <p className="text-xs text-[#6a6a6a]">Select a channel to drill down</p>
            ) : (
              <button type="button" onClick={() => update('channel', null)}
                className="text-xs font-medium text-[#8b7355] border border-[#8b7355] px-3 py-1.5 rounded-sm hover:bg-[#8b7355] hover:text-white transition-colors">
                Show all channels
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[520px]">
              <thead>
                <tr className="border-b border-[#e5e5e0] text-[#6a6a6a]">
                  <th className="text-left py-3 px-2 font-medium">Channel</th>
                  <th className="text-right py-3 px-2 font-medium">Spend</th>
                  <th className="text-right py-3 px-2 font-medium">Leads</th>
                  <th className="text-right py-3 px-2 font-medium">CPL</th>
                  <th className="text-right py-3 px-2 font-medium">Target CPL</th>
                  <th className="text-right py-3 px-2 font-medium">ROAS</th>
                  <th className="text-left py-3 px-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {summary.channels.map((row) => {
                  const active = row.id === channel;
                  return (
                    <tr key={row.id} className={`border-b border-[#f0f0eb] ${active ? 'bg-[#f5f0e8]' : 'hover:bg-[#f8f7f5]'}`}>
                      <td className="py-1 px-2">
                        <button type="button" aria-pressed={active}
                          onClick={() => update('channel', active ? null : row.id)}
                          className="py-2 text-left text-[#1a1a1a] underline decoration-[#d9cdbd] underline-offset-4 hover:decoration-[#8b7355]">
                          {row.name}
                        </button>
                      </td>
                      <td className="py-3 px-2 text-right text-[#4a4a4a]">{formatMoney(row.spend)}</td>
                      <td className="py-3 px-2 text-right text-[#4a4a4a]">{Math.round(row.leads).toLocaleString('en-US')}</td>
                      <td className="py-3 px-2 text-right text-[#4a4a4a]">{formatMoney(row.cpl)}</td>
                      <td className="py-3 px-2 text-right text-[#6a6a6a]">{formatMoney(row.targetCpl)}</td>
                      <td className="py-3 px-2 text-right text-[#4a4a4a]">{row.roas.toFixed(1)}x</td>
                      <td className="py-3 px-2">
                        <span className="inline-flex items-center gap-2 text-xs text-[#4a4a4a] whitespace-nowrap">
                          <span className={`w-2.5 h-2.5 rounded-full ${STATUS[row.status].dot}`} />
                          {STATUS[row.status].label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Meeting summary */}
        <div className="bg-[#1a1a1a] rounded-sm p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h3 className="font-heading text-lg text-white">Meeting-ready summary</h3>
            <button type="button" onClick={copy}
              className="inline-flex items-center gap-2 text-xs font-medium text-white border border-[#8b7355] px-3 py-1.5 rounded-sm hover:bg-[#8b7355] transition-colors">
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy summary'}
            </button>
          </div>
          <pre className="text-xs sm:text-sm text-gray-300 whitespace-pre-wrap font-sans leading-relaxed" data-testid="meeting-summary">{text}</pre>
        </div>
      </div>
    </div>
  );
}
