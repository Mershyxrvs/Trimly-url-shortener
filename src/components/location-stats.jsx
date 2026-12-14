import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  PALETTE,
  CHART_TOOLTIP_STYLE,
  CHART_AXIS_TICK,
  CHART_GRID_STROKE,
} from "@/lib/theme";

export default function LocationStats({stats = []}) {
  if (!Array.isArray(stats) || stats.length === 0) {
    return <div className="py-8 text-center text-white/60">No location data yet</div>;
  }
  const cityCount = stats.reduce((acc, item) => {
    const key = item.city || "Unknown";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const cities = Object.entries(cityCount)
    .map(([city, count]) => ({
      city,
      count,
    }))
    .sort((a, b) => b.count - a.count);

  return (
    <div style={{width: "100%", height: 300}}>
      <ResponsiveContainer>
        <LineChart width={700} height={300} data={cities.slice(0, 5)}>
          <CartesianGrid strokeDasharray="4 4" stroke={CHART_GRID_STROKE} />
          <XAxis
            dataKey="city"
            stroke={PALETTE.cyan}
            tick={CHART_AXIS_TICK}
            tickLine={false}
          />
          <YAxis
            stroke={PALETTE.yellow}
            allowDecimals={false}
            tick={CHART_AXIS_TICK}
            tickLine={false}
          />
          <Tooltip
            contentStyle={CHART_TOOLTIP_STYLE}
            labelStyle={{color: PALETTE.cyan, fontWeight: 900}}
            cursor={{stroke: PALETTE.magenta, strokeWidth: 2}}
          />
          <Legend wrapperStyle={{fontWeight: 700, color: PALETTE.white}} />
          <Line
            type="monotone"
            dataKey="count"
            name="Clicks"
            stroke={PALETTE.magenta}
            strokeWidth={4}
            dot={{fill: PALETTE.yellow, r: 6, stroke: PALETTE.purple, strokeWidth: 2}}
            activeDot={{fill: PALETTE.cyan, r: 8, stroke: PALETTE.magenta, strokeWidth: 2}}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
