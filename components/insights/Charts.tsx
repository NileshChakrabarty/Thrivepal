'use client';
// Recharts is lazy-loaded only on /insights. Bright bars in brand colours on white cards (DESIGN §6.6).
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export const TYPE_TONES: Record<string, { label: string; color: string }> = {
  shedding_increase: { label: 'hair fall', color: 'var(--marigold)' },
  no_change: { label: 'nothing changing', color: 'var(--cobalt)' },
  side_effect: { label: 'side effect', color: 'var(--tomato)' },
  worth_it: { label: 'worth it?', color: 'var(--teal)' },
  product_issue: { label: 'product', color: 'var(--lime)' },
  rumour: { label: 'rumour', color: 'var(--sky)' },
  question: { label: 'how-to question', color: 'var(--ink-soft)' },
  other: { label: 'other', color: 'var(--blush)' },
};

const axis = { fontFamily: 'var(--font-mono)', fontSize: 10, fill: 'var(--ink-soft)' };
const tip = {
  contentStyle: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink)' },
  cursor: { fill: 'var(--line)', opacity: 0.35 },
};

export function DoubtByWeek({ data }: { data: Record<string, number | string>[] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 6, right: 0, left: 0, bottom: 0 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="0" />
        <XAxis dataKey="week" tick={axis} tickLine={false} axisLine={{ stroke: 'var(--ink)' }} interval={3} />
        <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} width={26} />
        <Tooltip {...tip} labelFormatter={(w) => `week ${w}`} />
        {Object.entries(TYPE_TONES).map(([k, t]) => (
          <Bar key={k} dataKey={k} name={t.label} stackId="a" fill={t.color} isAnimationActive={false} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function QuitReasons({ data }: { data: { reason: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={data.length * 30 + 30}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }} barSize={7}>
        <CartesianGrid horizontal={false} stroke="var(--line)" />
        <XAxis type="number" tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
        <YAxis type="category" dataKey="reason" interval={0} tick={{ ...axis, fill: 'var(--ink)' }} tickLine={false} axisLine={{ stroke: 'var(--ink)' }} width={118} />
        <Tooltip {...tip} />
        <Bar dataKey="count" name="customers" fill="var(--marigold)" stroke="#1c1a26" strokeWidth={1.5} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
