import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface LogsByDayChartProps {
  logs: { logged_at: string }[];
  days?: number;
  title?: string;
}

function lastDays(days: number): { key: string; label: string }[] {
  const result: { key: string; label: string }[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - offset);
    result.push({
      key: date.toDateString(),
      label: date.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit' }),
    });
  }
  return result;
}

export default function LogsByDayChart({ logs, days = 7, title }: LogsByDayChartProps) {
  const buckets = lastDays(days);
  const counts = new Map<string, number>();
  for (const log of logs) {
    const key = new Date(log.logged_at).toDateString();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const data = buckets.map((bucket) => ({ dia: bucket.label, comidas: counts.get(bucket.key) ?? 0 }));
  const total = data.reduce((sum, item) => sum + item.comidas, 0);

  return (
    <div className="flex flex-col gap-2">
      {title && <h3 className="text-sm font-semibold text-slate-700">{title}</h3>}
      {total === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">No hay comidas registradas en este periodo.</p>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4ece7" />
              <XAxis dataKey="dia" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="comidas" name="Comidas" fill="#4a7360" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
