import {useMemo} from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  PALETTE,
  CHART_COLORS,
  CHART_TOOLTIP_STYLE,
  CHART_AXIS_TICK,
  CHART_GRID_STROKE,
  CHART_AREA_FILL,
  formatShortDate,
} from "@/lib/theme";

export default function LinkAnalytics({stats = [], range = 7}) {
  const now = useMemo(() => {
    const n = new Date();
    n.setHours(23, 59, 59, 999);
    return n;
  }, []);

  const filtered = useMemo(() => {
    if (range === "all") return stats;
    return stats.filter((c) => {
      const d = new Date(c.created_at);
      const diff = (now - d) / (1000 * 60 * 60 * 24);
      return diff <= range;
    });
  }, [stats, range, now]);

  const hasData = filtered.length > 0;

  const daily = useMemo(() => {
    if (range === "all") {
      const m = new Map();
      filtered.forEach((c) => {
        const k = (c.created_at || "").slice(0, 10);
        m.set(k, (m.get(k) || 0) + 1);
      });
      const sorted = Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0])).slice(-14);
      if (sorted.length === 0) return [];
      return sorted.map(([date, count]) => ({date: formatShortDate(date), count}));
    }
    const map = new Map();
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      map.set(key, 0);
    }
    filtered.forEach((c) => {
      const k = (c.created_at || "").slice(0, 10);
      if (map.has(k)) map.set(k, (map.get(k) || 0) + 1);
    });
    return Array.from(map.entries()).map(([date, count]) => ({date: formatShortDate(date), count}));
  }, [filtered, range, now]);

  const deviceData = useMemo(() => {
    const m = new Map();
    filtered.forEach((c) => m.set(c.device || "desktop", (m.get(c.device || "desktop") || 0) + 1));
    return Array.from(m.entries()).map(([name, value]) => ({name, value})).sort((a, b) => b.value - a.value);
  }, [filtered]);

  const locationData = useMemo(() => {
    const m = new Map();
    filtered.forEach((c) => {
      const k = c.country && c.country !== "Unknown" ? c.country : c.city || "Unknown";
      m.set(k, (m.get(k) || 0) + 1);
    });
    return Array.from(m.entries()).map(([name, value]) => ({name, value})).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [filtered]);

  const hourlyData = useMemo(() => {
    const arr = Array.from({length: 24}, (_, h) => ({hour: `${h}h`, count: 0}));
    filtered.forEach((c) => {
      const h = new Date(c.created_at).getHours();
      if (!isNaN(h)) arr[h].count += 1;
    });
    return arr;
  }, [filtered]);

  const today = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    return filtered.filter((c) => (c.created_at || "").slice(0, 10) === todayKey).length;
  }, [filtered]);

  const last7 = useMemo(() => {
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 6);
    return stats.filter((c) => new Date(c.created_at) >= weekAgo).length;
  }, [stats, now]);

  const uniqueCities = useMemo(() => new Set(filtered.map((c) => c.city).filter(Boolean)).size, [filtered]);
  const peak = useMemo(() => daily.reduce((a, b) => (b.count > a.count ? b : a), {count: 0, date: "-"}), [daily]);

  if (!stats.length) {
    return <div className="rounded-2xl border-4 border-dashed border-white/10 bg-white/[0.03] p-8 text-center text-white/50">No clicks yet — share your link and data will appear here.</div>;
  }

  if (!hasData) {
    return <div className="rounded-2xl border-4 border-dashed border-white/10 bg-white/[0.03] p-8 text-center text-white/50">No clicks in this range. Try &ldquo;All&rdquo;.</div>;
  }

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border-2 border-max-orange bg-max-orange/10 px-4 py-3 text-center">
          <p className="font-heading text-xs font-black uppercase tracking-widest text-max-orange">Total</p>
          <p className="font-heading text-3xl font-black text-white">{filtered.length}</p>
        </div>
        <div className="rounded-2xl border-2 border-max-cyan bg-max-cyan/10 px-4 py-3 text-center">
          <p className="font-heading text-xs font-black uppercase tracking-widest text-max-cyan">Today</p>
          <p className="font-heading text-3xl font-black text-white">{today}</p>
        </div>
        <div className="rounded-2xl border-2 border-max-magenta bg-max-magenta/10 px-4 py-3 text-center">
          <p className="font-heading text-xs font-black uppercase tracking-widest text-max-magenta">Last 7d</p>
          <p className="font-heading text-3xl font-black text-white">{last7}</p>
        </div>
        <div className="rounded-2xl border-2 border-max-yellow bg-max-yellow/10 px-4 py-3 text-center">
          <p className="font-heading text-xs font-black uppercase tracking-widest text-max-yellow">Cities</p>
          <p className="font-heading text-3xl font-black text-white">{uniqueCities}</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <p className="font-heading text-xs font-black uppercase tracking-widest text-white/40">Peak: {peak.date} • {peak.count} clicks</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border-4 border-max-magenta bg-max-muted/60 p-4 shadow-multi">
          <h4 className="mb-3 font-heading text-sm font-black uppercase tracking-widest text-max-magenta">Clicks over time 📈</h4>
          <div style={{width: "100%", height: 220}}>
            <ResponsiveContainer>
              <AreaChart data={daily}>
                <CartesianGrid strokeDasharray="4 4" stroke={CHART_GRID_STROKE} />
                <XAxis dataKey="date" stroke={PALETTE.cyan} tick={CHART_AXIS_TICK} tickLine={false} />
                <YAxis allowDecimals={false} stroke={PALETTE.yellow} tick={CHART_AXIS_TICK} tickLine={false} width={28} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={{color: PALETTE.cyan, fontWeight: 900}} />
                <Area type="monotone" dataKey="count" stroke={PALETTE.magenta} strokeWidth={3} fill={CHART_AREA_FILL} dot={{r: 3, fill: PALETTE.yellow, stroke: PALETTE.purple, strokeWidth: 2}} activeDot={{r: 6, fill: PALETTE.cyan, stroke: PALETTE.magenta}} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border-4 border-max-cyan bg-max-muted/60 p-4 shadow-multi">
          <h4 className="mb-3 font-heading text-sm font-black uppercase tracking-widest text-max-cyan">Devices 📱</h4>
          <div style={{width: "100%", height: 220}}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={deviceData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={78} innerRadius={42} labelLine={false} label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {deviceData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} stroke={PALETTE.bg} strokeWidth={3} />
                  ))}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{fontSize: 12, fontWeight: 700, color: PALETTE.white}} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border-4 border-max-yellow bg-max-muted/60 p-4 shadow-multi">
          <h4 className="mb-3 font-heading text-sm font-black uppercase tracking-widest text-max-yellow">Locations 📍</h4>
          <div style={{width: "100%", height: 220}}>
            <ResponsiveContainer>
              <BarChart data={locationData} layout="vertical" margin={{left: 20}}>
                <CartesianGrid strokeDasharray="4 4" stroke={CHART_GRID_STROKE} />
                <XAxis type="number" allowDecimals={false} stroke={PALETTE.yellow} tick={CHART_AXIS_TICK} />
                <YAxis type="category" dataKey="name" stroke={PALETTE.magenta} tick={CHART_AXIS_TICK} width={90} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="value" radius={[0, 12, 12, 0]}>
                  {locationData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border-4 border-max-orange bg-max-muted/60 p-4 shadow-multi">
          <h4 className="mb-3 font-heading text-sm font-black uppercase tracking-widest text-max-orange">Hourly spread 🕒</h4>
          <div style={{width: "100%", height: 220}}>
            <ResponsiveContainer>
              <BarChart data={hourlyData}>
                <CartesianGrid strokeDasharray="4 4" stroke={CHART_GRID_STROKE} />
                <XAxis dataKey="hour" stroke={PALETTE.cyan} tick={{...CHART_AXIS_TICK, fontSize: 10}} interval={2} />
                <YAxis allowDecimals={false} stroke={PALETTE.yellow} tick={CHART_AXIS_TICK} width={28} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="count" fill={PALETTE.orange} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent clicks table */}
      <div className="rounded-3xl border-4 border-max-purple/30 bg-max-muted/30 p-4">
        <h4 className="mb-3 font-heading text-sm font-black uppercase tracking-widest text-max-purple">Recent clicks 🧾</h4>
        {filtered.slice(-20).reverse().length === 0 ? (
          <p className="py-4 text-center text-sm text-white/50">No clicks in range</p>
        ) : (
          <div className="max-h-64 overflow-auto rounded-2xl border border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-max-bg/80 backdrop-blur">
                <tr className="font-heading text-xs font-black uppercase tracking-widest text-white/50">
                  <th className="px-3 py-2">When</th>
                  <th className="px-3 py-2">City / Country</th>
                  <th className="px-3 py-2">Device</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(-20).reverse().map((c) => (
                  <tr key={c.id} className="border-t border-white/5 hover:bg-white/5">
                    <td className="px-3 py-2 text-white/80">{new Date(c.created_at).toLocaleString()}</td>
                    <td className="px-3 py-2 text-white">{c.city || "Unknown"} {c.country ? `• ${c.country}` : ""}</td>
                    <td className="px-3 py-2"><span className="rounded-full border border-white/10 bg-white/10 px-2 py-0.5 text-xs font-bold text-white">{c.device || "desktop"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
