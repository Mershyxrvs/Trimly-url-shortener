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

export default function DashboardCharts({clicks = [], urls = [], range = 7}) {
  const now = new Date();
  now.setHours(23, 59, 59, 999);

  const rangeFiltered = clicks.filter((c) => {
    if (range === "all") return true;
    const d = new Date(c.created_at);
    const diffDays = (now - d) / (1000 * 60 * 60 * 24);
    return diffDays <= range;
  });

  const hasData = rangeFiltered.length > 0;

  // Daily series
  const daily = (() => {
    if (range === "all") {
      // group by date for all data, take last 14 distinct dates
      const map = new Map();
      rangeFiltered.forEach((c) => {
        const k = (c.created_at || "").slice(0, 10);
        map.set(k, (map.get(k) || 0) + 1);
      });
      const sorted = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0])).slice(-14);
      return sorted.map(([date, count]) => ({date: formatShortDate(date), count}));
    }
    const map = new Map();
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      map.set(key, 0);
    }
    rangeFiltered.forEach((c) => {
      const k = (c.created_at || "").slice(0, 10);
      if (map.has(k)) map.set(k, (map.get(k) || 0) + 1);
    });
    return Array.from(map.entries()).map(([date, count]) => ({date: formatShortDate(date), count}));
  })();

  const deviceData = (() => {
    const m = new Map();
    rangeFiltered.forEach((c) => {
      const k = c.device || "desktop";
      m.set(k, (m.get(k) || 0) + 1);
    });
    return Array.from(m.entries())
      .map(([name, value]) => ({name, value}))
      .sort((a, b) => b.value - a.value);
  })();

  const countryData = (() => {
    const m = new Map();
    rangeFiltered.forEach((c) => {
      const k = c.country || c.city || "Unknown";
      m.set(k, (m.get(k) || 0) + 1);
    });
    return Array.from(m.entries())
      .map(([name, value]) => ({name, value}))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  })();

  const hourlyData = (() => {
    const arr = Array.from({length: 24}, (_, h) => ({hour: `${h}h`, count: 0}));
    rangeFiltered.forEach((c) => {
      const h = new Date(c.created_at).getHours();
      if (!isNaN(h)) arr[h].count += 1;
    });
    return arr;
  })();

  const topLinks = (() => {
    if (!urls?.length) return [];
    const byId = new Map();
    rangeFiltered.forEach((c) => byId.set(c.url_id, (byId.get(c.url_id) || 0) + 1));
    return urls
      .map((u) => ({...u, clicks: byId.get(u.id) || 0}))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 5);
  })();

  const peak = daily.reduce((a, b) => (b.count > a.count ? b : a), {count: 0, date: "-"});

  if (!hasData) {
    return (
      <div className="rounded-3xl border-4 border-dashed border-white/10 bg-white/[0.03] p-10 text-center">
        <p className="font-heading text-sm font-black uppercase tracking-widest text-white/40">No click data yet</p>
        <p className="mt-2 text-sm text-white/50">Share a link — analytics will light up here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Insight strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border-2 border-max-cyan bg-max-cyan/10 px-4 py-3 text-center">
          <p className="font-heading text-xs font-black uppercase tracking-widest text-max-cyan">In range</p>
          <p className="font-heading text-2xl font-black text-white">{rangeFiltered.length}</p>
        </div>
        <div className="rounded-2xl border-2 border-max-magenta bg-max-magenta/10 px-4 py-3 text-center">
          <p className="font-heading text-xs font-black uppercase tracking-widest text-max-magenta">Peak day</p>
          <p className="font-heading text-lg font-black text-white truncate">{peak.date} • {peak.count}</p>
        </div>
        <div className="rounded-2xl border-2 border-max-yellow bg-max-yellow/10 px-4 py-3 text-center">
          <p className="font-heading text-xs font-black uppercase tracking-widest text-max-yellow">Avg / day</p>
          <p className="font-heading text-2xl font-black text-white">{(rangeFiltered.length / (range === "all" ? Math.max(daily.length, 1) : range)).toFixed(1)}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Timeline */}
        <div className="rounded-3xl border-4 border-max-magenta bg-max-muted/60 p-4 shadow-multi backdrop-blur-sm">
          <h3 className="mb-3 font-heading text-sm font-black uppercase tracking-widest text-max-magenta">Clicks over time 📈</h3>
          <div style={{width: "100%", height: 220}}>
            <ResponsiveContainer>
              <AreaChart data={daily}>
                <CartesianGrid strokeDasharray="4 4" stroke={CHART_GRID_STROKE} />
                <XAxis dataKey="date" stroke={PALETTE.cyan} tick={CHART_AXIS_TICK} tickLine={false} />
                <YAxis allowDecimals={false} stroke={PALETTE.yellow} tick={CHART_AXIS_TICK} tickLine={false} width={28} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={{color: PALETTE.cyan, fontWeight: 900}} />
                <Area type="monotone" dataKey="count" stroke={PALETTE.magenta} strokeWidth={3} fill={CHART_AREA_FILL} dot={{fill: PALETTE.yellow, r: 3, stroke: PALETTE.purple, strokeWidth: 2}} activeDot={{r: 6, fill: PALETTE.cyan, stroke: PALETTE.magenta, strokeWidth: 2}} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Device */}
        <div className="rounded-3xl border-4 border-max-cyan bg-max-muted/60 p-4 shadow-multi backdrop-blur-sm">
          <h3 className="mb-3 font-heading text-sm font-black uppercase tracking-widest text-max-cyan">Devices 📱</h3>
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

        {/* Country / City */}
        <div className="rounded-3xl border-4 border-max-yellow bg-max-muted/60 p-4 shadow-multi backdrop-blur-sm">
          <h3 className="mb-3 font-heading text-sm font-black uppercase tracking-widest text-max-yellow">Top locations 📍</h3>
          <div style={{width: "100%", height: 220}}>
            <ResponsiveContainer>
              <BarChart data={countryData} layout="vertical" margin={{left: 20}}>
                <CartesianGrid strokeDasharray="4 4" stroke={CHART_GRID_STROKE} />
                <XAxis type="number" allowDecimals={false} stroke={PALETTE.yellow} tick={CHART_AXIS_TICK} />
                <YAxis type="category" dataKey="name" stroke={PALETTE.magenta} tick={CHART_AXIS_TICK} width={90} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="value" radius={[0, 12, 12, 0]}>
                  {countryData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hourly */}
        <div className="rounded-3xl border-4 border-max-orange bg-max-muted/60 p-4 shadow-multi backdrop-blur-sm">
          <h3 className="mb-3 font-heading text-sm font-black uppercase tracking-widest text-max-orange">Hourly spread 🕒</h3>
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

      {/* Top links */}
      <div className="rounded-3xl border-4 border-max-purple bg-max-muted/40 p-4 backdrop-blur-sm">
        <h3 className="mb-3 font-heading text-sm font-black uppercase tracking-widest text-max-purple">Top links in range 🏆</h3>
        {topLinks.length === 0 ? (
          <p className="py-4 text-center text-sm text-white/50">No links yet</p>
        ) : (
          <div className="space-y-2">
            {topLinks.map((u) => {
              const max = topLinks[0]?.clicks || 1;
              const pct = (u.clicks / max) * 100;
              return (
                <div key={u.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-max-bg/40 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-heading font-black text-white">{u.title || "Untitled"}</p>
                    <p className="truncate text-xs font-bold text-max-cyan">{u.custom_url || u.short_url}</p>
                  </div>
                  <div className="w-24">
                    <div className="h-2 rounded-full bg-white/10">
                      <div className="h-2 rounded-full bg-max-magenta" style={{width: `${pct}%`}} />
                    </div>
                    <p className="mt-1 text-right text-xs font-black text-max-yellow">{u.clicks} clicks</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
