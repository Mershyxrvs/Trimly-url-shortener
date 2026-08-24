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

const tooltipStyle = {
  backgroundColor: "#2D1B4E",
  border: "3px solid #FF3AF2",
  borderRadius: "12px",
  color: "#FFFFFF",
  fontWeight: "bold",
};

export default function Location({stats = []}) {
  const cityCount = stats.reduce((acc, item) => {
    if (acc[item.city]) {
      acc[item.city] += 1;
    } else {
      acc[item.city] = 1;
    }
    return acc;
  }, {});

  const cities = Object.entries(cityCount).map(([city, count]) => ({
    city,
    count,
  }));

  return (
    <div style={{width: "100%", height: 300}}>
      <ResponsiveContainer>
        <LineChart width={700} height={300} data={cities.slice(0, 5)}>
          <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.1)" />
          <XAxis
            dataKey="city"
            stroke="#00F5D4"
            tick={{fill: "#FFFFFF", fontWeight: 700}}
            tickLine={false}
          />
          <YAxis
            stroke="#FFE600"
            allowDecimals={false}
            tick={{fill: "#FFFFFF", fontWeight: 700}}
            tickLine={false}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            labelStyle={{color: "#00F5D4", fontWeight: 900}}
            cursor={{stroke: "#FF3AF2", strokeWidth: 2}}
          />
          <Legend wrapperStyle={{fontWeight: 700, color: "#FFFFFF"}} />
          <Line
            type="monotone"
            dataKey="count"
            name="Clicks"
            stroke="#FF3AF2"
            strokeWidth={4}
            dot={{fill: "#FFE600", r: 6, stroke: "#7B2FFF", strokeWidth: 2}}
            activeDot={{fill: "#00F5D4", r: 8, stroke: "#FF3AF2", strokeWidth: 2}}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
