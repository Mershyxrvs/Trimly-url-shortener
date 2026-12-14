import {PieChart, Pie, Cell, ResponsiveContainer} from "recharts";
import {PALETTE, CHART_COLORS} from "@/lib/theme";

export default function DeviceStats({stats = []}) {
  if (!Array.isArray(stats) || stats.length === 0) {
    return <div className="py-8 text-center text-white/60">No device data yet</div>;
  }
  const deviceCount = stats.reduce((acc, item) => {
    const key = item.device || "unknown";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const result = Object.keys(deviceCount)
    .map((device) => ({
      device,
      count: deviceCount[device],
    }))
    .sort((a, b) => b.count - a.count);

  return (
    <div style={{width: "100%", height: 300}}>
      <ResponsiveContainer>
        <PieChart width={700} height={400}>
          <Pie
            data={result}
            labelLine={false}
            label={({device, percent}) =>
              `${device}: ${(percent * 100).toFixed(0)}%`
            }
            dataKey="count"
            labelStyle={{fill: PALETTE.white, fontWeight: 700}}
          >
            {result.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={CHART_COLORS[index % CHART_COLORS.length]}
                stroke={PALETTE.bg}
                strokeWidth={3}
              />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
