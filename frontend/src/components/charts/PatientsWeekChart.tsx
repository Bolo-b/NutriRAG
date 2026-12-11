import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { LinkedPatient } from '../../types/data';

interface PatientsWeekChartProps {
  patients: LinkedPatient[];
}

export default function PatientsWeekChart({ patients }: PatientsWeekChartProps) {
  const data = patients.map((p) => ({ paciente: p.name, comidas: p.logsLast7Days }));

  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-slate-500">Sin pacientes vinculados.</p>;
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4ece7" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
          <YAxis type="category" dataKey="paciente" width={130} tick={{ fontSize: 12 }} />
          <Tooltip />
          <Bar dataKey="comidas" name="Comidas (7 días)" fill="#10845f" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
