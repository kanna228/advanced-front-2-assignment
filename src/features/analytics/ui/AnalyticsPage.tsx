import { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { SOURCES } from "@/mocks/seed";
import { assess } from "@/entities/source/lib/temporal";
import { statusLabels, type Status } from "@/entities/source/model/types";
export default function AnalyticsPage({ asOf }: { asOf: string }) {
  const data = useMemo(() => {
    const counts: Record<Status, number> = {
      current: 0,
      outdated: 0,
      uncertain: 0,
      not_yet_valid: 0,
    };
    SOURCES.forEach((s) => counts[assess(s, asOf).status]++);
    return Object.entries(counts).map(([key, value]) => ({
      name: statusLabels[key as Status],
      value,
    }));
  }, [asOf]);
  return (
    <section className="analytics">
      <div>
        <h2>Temporal health distribution</h2>
        <p>3,000 synthetic sources · assessed on {asOf}</p>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="value" fill="#709b52" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div>
        <h2>Knowledge readiness</h2>
        <p>Metadata screening, not factual verification.</p>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={75}
              outerRadius={110}
            >
              {data.map((d, i) => (
                <Cell
                  key={d.name}
                  fill={["#709b52", "#e49275", "#dbb65c", "#9296c9"][i]}
                />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
