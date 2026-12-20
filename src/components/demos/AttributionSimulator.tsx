import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Slider } from '@/components/ui/slider';
import {
  CHANNELS, DEFAULT_HALF_LIFE, JOURNEYS, MODELS, budgetMoved, channelResults, creditWeights, reallocate,
  type ModelId,
} from '@/lib/demo/attribution';
import { formatMoney, formatPercent } from '@/lib/demo/executiveDashboard';

const channelName = (id: string) => CHANNELS.find((c) => c.id === id)!.name;

export default function AttributionSimulator() {
  const [params, setParams] = useSearchParams();
  const [halfLife, setHalfLife] = useState(DEFAULT_HALF_LIFE);
  const [journeyId, setJourneyId] = useState(JOURNEYS[3].id);

  const modelParam = params.get('model');
  const model: ModelId = MODELS.some((m) => m.id === modelParam) ? (modelParam as ModelId) : 'linear';
  const modelInfo = MODELS.find((m) => m.id === model)!;

  const setModel = (id: ModelId) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('model', id);
      return next;
    }, { replace: true, preventScrollReset: true });

  const baseline = useMemo(() => channelResults('last_click'), []);
  const results = useMemo(() => channelResults(model, halfLife), [model, halfLife]);
  const basePlan = useMemo(() => reallocate(baseline), [baseline]);
  const plan = useMemo(() => reallocate(results), [results]);
  const moved = budgetMoved(basePlan.map((p) => p.suggested), plan.map((p) => p.suggested));

  const chartData = results.map((r, i) => ({ name: r.name, 'Last click': Math.round(baseline[i].revenue), [modelInfo.name]: Math.round(r.revenue) }));
  const journey = JOURNEYS.find((j) => j.id === journeyId)!;
  const weights = creditWeights(journey.touches, model, halfLife);

  const biggestGain = results
    .map((r, i) => ({ name: r.name, diff: r.revenue - baseline[i].revenue }))
    .sort((a, b) => b.diff - a.diff)[0];
  const biggestLoss = results
    .map((r, i) => ({ name: r.name, diff: r.revenue - baseline[i].revenue }))
    .sort((a, b) => a.diff - b.diff)[0];

  return (
    <div className="bg-white rounded-sm border border-[#e5e5e0] shadow-sm" data-testid="attribution-simulator">
      {/* Controls */}
      <div className="px-4 sm:px-6 py-4 border-b border-[#e5e5e0]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="font-heading text-xl text-[#1a1a1a]">Choose an attribution model</p>
          <p className="text-xs text-[#8b7355]">Sample data · 1,000 conversions · $120K spend</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Attribution model">
          {MODELS.map((m) => (
            <button key={m.id} type="button" aria-pressed={m.id === model} onClick={() => setModel(m.id)}
              className={`px-4 py-2 text-sm rounded-sm border transition-colors ${
                m.id === model
                  ? 'bg-[#1a1a1a] border-[#1a1a1a] text-white'
                  : 'bg-[#f8f7f5] border-[#e5e5e0] text-[#4a4a4a] hover:border-[#8b7355]'
              }`}>
              {m.name}
            </button>
          ))}
        </div>
        <p className="text-sm text-[#4a4a4a] mt-3" data-testid="model-description">{modelInfo.description}</p>
        {model === 'time_decay' && (
          <div className="mt-4 max-w-sm">
            <label htmlFor="half-life" className="text-xs text-[#6a6a6a] block mb-2">
              Half-life: <span className="text-[#1a1a1a] font-medium">{halfLife} days</span>
            </label>
            <Slider id="half-life" aria-label="Half-life in days" min={1} max={30} step={1} value={[halfLife]}
              onValueChange={([v]) => setHalfLife(v)} />
          </div>
        )}
      </div>

      <div className="p-4 sm:p-6 space-y-8">
        {/* Headline */}
        <div className="grid sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-[#f8f7f5] p-4 rounded-sm">
            <p className="text-xs text-[#6a6a6a] mb-1">Budget that changes hands vs the last-click plan</p>
            <p className="text-3xl font-heading text-[#8b7355]" data-testid="budget-moved">{Math.round(moved * 100)}%</p>
          </div>
          <div className="bg-[#f8f7f5] p-4 rounded-sm">
            <p className="text-xs text-[#6a6a6a] mb-1">Gains the most credit</p>
            <p className="text-xl font-heading text-[#1a1a1a]">{biggestGain.diff > 0 ? biggestGain.name : '—'}</p>
            <p className="text-xs text-green-700">{biggestGain.diff > 0 ? `+${formatMoney(biggestGain.diff)} revenue credited` : 'Same as last click'}</p>
          </div>
          <div className="bg-[#f8f7f5] p-4 rounded-sm">
            <p className="text-xs text-[#6a6a6a] mb-1">Loses the most credit</p>
            <p className="text-xl font-heading text-[#1a1a1a]">{biggestLoss.diff < 0 ? biggestLoss.name : '—'}</p>
            <p className="text-xs text-red-600">{biggestLoss.diff < 0 ? `−${formatMoney(-biggestLoss.diff)} revenue credited` : 'Same as last click'}</p>
          </div>
        </div>

        {/* Chart */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-medium text-[#6a6a6a] uppercase tracking-wide">Revenue credited by channel</h3>
            <div className="flex items-center gap-4 text-xs text-[#6a6a6a]">
              <span className="flex items-center gap-2"><span className="w-3 h-3 bg-[#d9d4cc] rounded-sm" /> Last click</span>
              <span className="flex items-center gap-2"><span className="w-3 h-3 bg-[#8b7355] rounded-sm" /> {modelInfo.name}</span>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#f0f0eb" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6a6a6a' }} tickLine={false} axisLine={{ stroke: '#e5e5e0' }} interval={0}
                  tickFormatter={(v: string) => (v.length > 12 ? v.replace('Meta ', '').replace(' Search', '') : v)} />
                <YAxis tick={{ fontSize: 11, fill: '#6a6a6a' }} tickLine={false} axisLine={false} width={48} tickFormatter={(v: number) => formatMoney(v)} />
                <Tooltip cursor={{ fill: '#f8f7f5' }} contentStyle={{ borderRadius: 2, border: '1px solid #e5e5e0', fontSize: 12 }}
                  formatter={(v: number) => formatMoney(v)} />
                <Bar dataKey="Last click" fill="#d9d4cc" isAnimationActive={false} />
                {model !== 'last_click' && <Bar dataKey={modelInfo.name} fill="#8b7355" isAnimationActive={false} />}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Channel table */}
        <div>
          <h3 className="text-sm font-medium text-[#6a6a6a] uppercase tracking-wide mb-3">Channel performance and suggested budget</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[680px]">
              <thead>
                <tr className="border-b border-[#e5e5e0] text-[#6a6a6a]">
                  <th className="text-left py-3 px-2 font-medium">Channel</th>
                  <th className="text-right py-3 px-2 font-medium">Spend</th>
                  <th className="text-right py-3 px-2 font-medium">Conversions</th>
                  <th className="text-right py-3 px-2 font-medium">ROAS (last click)</th>
                  <th className="text-right py-3 px-2 font-medium">ROAS ({modelInfo.name})</th>
                  <th className="text-right py-3 px-2 font-medium">Suggested budget</th>
                  <th className="text-right py-3 px-2 font-medium">Change</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => {
                  const change = plan[i].suggested / r.spend - 1;
                  return (
                    <tr key={r.id} className="border-b border-[#f0f0eb]">
                      <td className="py-3 px-2">
                        <span className="text-[#1a1a1a]">{r.name}</span>
                        <span className="block text-xs text-[#6a6a6a]">{r.funnel}</span>
                      </td>
                      <td className="py-3 px-2 text-right text-[#4a4a4a]">{formatMoney(r.spend)}</td>
                      <td className="py-3 px-2 text-right text-[#4a4a4a]">{Math.round(r.conversions)}</td>
                      <td className="py-3 px-2 text-right text-[#6a6a6a]">{baseline[i].roas.toFixed(1)}x</td>
                      <td className="py-3 px-2 text-right text-[#1a1a1a] font-medium">{r.roas.toFixed(1)}x</td>
                      <td className="py-3 px-2 text-right text-[#4a4a4a]">{formatMoney(plan[i].suggested)}</td>
                      <td className={`py-3 px-2 text-right ${change >= 0 ? 'text-green-700' : 'text-red-600'}`}>{formatPercent(change)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[#6a6a6a] mt-3">
            Suggested budget sits halfway between a channel's share of today's spend and its share of credited revenue, with the total held at $120K.
          </p>
        </div>

        {/* Journey credit */}
        <div>
          <h3 className="text-sm font-medium text-[#6a6a6a] uppercase tracking-wide mb-3">How one journey is credited</h3>
          <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Customer journey">
            {JOURNEYS.filter((j) => j.touches.length > 1).slice(0, 5).map((j) => (
              <button key={j.id} type="button" aria-pressed={j.id === journeyId} onClick={() => setJourneyId(j.id)}
                className={`px-3 py-1.5 text-xs rounded-sm border transition-colors ${
                  j.id === journeyId ? 'bg-[#8b7355] border-[#8b7355] text-white' : 'border-[#e5e5e0] text-[#4a4a4a] hover:border-[#8b7355]'
                }`}>
                {j.touches.length} touches · {j.conversions} conversions
              </button>
            ))}
          </div>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {journey.touches.map((touch, i) => (
              <li key={i} className="bg-[#f8f7f5] border border-[#e5e5e0] rounded-sm p-4">
                <p className="text-xs text-[#6a6a6a]">
                  Touch {i + 1} · {touch.daysBefore === 0 ? 'day of conversion' : `${touch.daysBefore} days before`}
                </p>
                <p className="text-sm font-medium text-[#1a1a1a] mt-1">{channelName(touch.channel)}</p>
                <div className="h-1.5 bg-[#e5e5e0] rounded-full mt-3 overflow-hidden">
                  <div className="h-full bg-[#8b7355] transition-all duration-300" style={{ width: `${weights[i] * 100}%` }} />
                </div>
                <p className="text-xl font-heading text-[#8b7355] mt-2">{Math.round(weights[i] * 100)}% credit</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
