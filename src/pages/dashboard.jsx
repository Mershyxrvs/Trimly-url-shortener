import {useEffect, useMemo, useState} from "react";
import {BarLoader} from "react-spinners";
import {
  Filter,
  MousePointerClick,
  Link2,
  RefreshCw,
  Clock,
  AlertTriangle,
  LayoutGrid,
  List,
  ArrowUpDown,
  Download,
  Trash2,
  CheckSquare,
  TrendingUp,
  Copy,
} from "lucide-react";
import {useSearchParams} from "react-router-dom";
import {toast} from "sonner";

import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {CreateLink} from "@/components/create-link";
import LinkCard from "@/components/link-card";
import EmptyState from "@/components/empty-state";
import useFetch from "@/hooks/use-fetch";
import {getUrls, deleteUrl} from "@/db/apiUrls";
import {getClicksForUrls} from "@/db/apiClicks";
import {UrlState} from "@/context";
import {getShortUrl} from "@/lib/utils";
import {PALETTE} from "@/lib/theme";
import DashboardCharts from "@/components/dashboard-charts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const STAT_STYLES = [
  {border: "border-max-magenta", icon: Link2, iconBg: "bg-max-magenta/20", iconColor: "text-max-magenta", rotate: "-rotate-1"},
  {border: "border-max-cyan", icon: MousePointerClick, iconBg: "bg-max-cyan/20", iconColor: "text-max-cyan", rotate: "rotate-1 sm:translate-y-2"},
  {border: "border-max-yellow", icon: TrendingUp, iconBg: "bg-max-yellow/20", iconColor: "text-max-yellow", rotate: "rotate-1"},
];

const SkeletonStat = ({style}) => (
  <div className={`relative rounded-3xl border-4 ${style.border} ${style.rotate} bg-max-muted/80 p-8 shadow-multi backdrop-blur-sm`}>
    <span className="absolute -top-5 right-6 rounded-full border-4 border-dashed border-max-yellow bg-max-bg p-3 shadow-glow">
      <div className="h-7 w-7 animate-pulse rounded bg-white/20" />
    </span>
    <div className="h-4 w-28 animate-pulse rounded bg-white/10" />
    <div className="mt-3 h-12 w-20 animate-pulse rounded bg-white/10" />
  </div>
);

const SkeletonRow = () => (
  <div className="animate-pulse rounded-2xl border-2 border-white/10 bg-white/5 p-5">
    <div className="h-5 w-1/3 rounded bg-white/10" />
    <div className="mt-3 h-4 w-2/3 rounded bg-white/5" />
  </div>
);

function exportCsv(urls) {
  const header = ["title", "short_url", "custom_url", "original_url", "created_at", "clicks"];
  const rows = urls.map((u) => [
    `"${(u.title || "").replace(/"/g, '""')}"`,
    u.short_url || "",
    u.custom_url || "",
    `"${(u.original_url || "").replace(/"/g, '""')}"`,
    u.created_at || "",
    u._clicks ?? 0,
  ]);
  const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], {type: "text/csv"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `trimly-links-${new Date().toISOString().slice(0,10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const Dashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const initialSort = searchParams.get("sort") || "newest";
  const [searchQuery, setSearchQuery] = useState(initialQ);
  const [sortBy, setSortBy] = useState(initialSort);
  const [visibleCount, setVisibleCount] = useState(6);
  const [viewMode, setViewMode] = useState(() => localStorage.getItem("trimly_view") || "cards");
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [range, setRange] = useState(7);

  const {user} = UrlState();
  const {loading, error, data: urls, fn: fnUrls} = useFetch(getUrls);
  const {loading: loadingClicks, data: clicks, fn: fnClicks} = useFetch(getClicksForUrls);

  useEffect(() => {
    if (user?.id) fnUrls(user.id);
  }, [user?.id]);

  useEffect(() => {
    if (urls?.length) fnClicks(urls.map((u) => u.id));
  }, [urls]);

  useEffect(() => {
    setVisibleCount(6);
  }, [searchQuery, sortBy]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set("q", searchQuery);
    if (sortBy !== "newest") params.set("sort", sortBy);
    setSearchParams(params, {replace: true});
  }, [searchQuery, sortBy, setSearchParams]);

  useEffect(() => {
    localStorage.setItem("trimly_view", viewMode);
  }, [viewMode]);

  const clicksByUrl = useMemo(() => {
    const m = new Map();
    (clicks || []).forEach((c) => m.set(c.url_id, (m.get(c.url_id) || 0) + 1));
    return m;
  }, [clicks]);

  const enrichedUrls = useMemo(() => {
    if (!urls) return null;
    return urls.map((u) => ({...u, _clicks: clicksByUrl.get(u.id) || 0}));
  }, [urls, clicksByUrl]);

  const filteredUrls = useMemo(() => {
    if (!enrichedUrls) return null;
    const q = searchQuery.trim().toLowerCase();
    let list = enrichedUrls;
    if (q) {
      list = list.filter(
        (u) =>
          u.title?.toLowerCase().includes(q) ||
          u.custom_url?.toLowerCase().includes(q) ||
          u.short_url?.toLowerCase().includes(q) ||
          u.original_url?.toLowerCase().includes(q)
      );
    }
    const sorted = [...list];
    switch (sortBy) {
      case "oldest":
        sorted.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        break;
      case "clicks":
        sorted.sort((a, b) => (b._clicks || 0) - (a._clicks || 0));
        break;
      case "title":
        sorted.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
        break;
      case "newest":
      default:
        sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        break;
    }
    return sorted;
  }, [enrichedUrls, searchQuery, sortBy]);

  const stats = useMemo(() => {
    const totalClicks = clicks?.length ?? 0;
    const totalLinks = urls?.length ?? 0;
    const avg = totalLinks ? (totalClicks / totalLinks).toFixed(1) : "0";
    return [
      {title: "Links Created", value: totalLinks},
      {title: "Total Clicks", value: totalClicks},
      {title: "Avg / Link", value: avg},
    ];
  }, [urls, clicks]);

  // 7-day sparkline data
  const sparkline = useMemo(() => {
    if (!clicks?.length) return [];
    const days = 7;
    const map = new Map();
    for (let i = 0; i < days; i++) {
      const d = new Date();
      d.setHours(0,0,0,0);
      d.setDate(d.getDate() - (days - 1 - i));
      const key = d.toISOString().slice(0,10);
      map.set(key, 0);
    }
    clicks.forEach((c) => {
      const key = (c.created_at || "").slice(0,10);
      if (map.has(key)) map.set(key, map.get(key) + 1);
    });
    return Array.from(map.entries()).map(([date, count]) => ({date, count}));
  }, [clicks]);

  const isEmpty = !loading && !error && urls?.length === 0;
  const hasData = !loading && !error && urls?.length > 0;
  const recentUrls = hasData ? (filteredUrls || []).slice(0, 3) : [];
  const displayUrls = hasData ? (filteredUrls || []).slice(0, visibleCount) : [];
  const hasMore = hasData && (filteredUrls?.length ?? 0) > visibleCount;
  const noResults = hasData && filteredUrls?.length === 0;

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const toggleSelectAll = () => {
    if (!filteredUrls) return;
    const allVisible = displayUrls.map((u) => u.id);
    const allSelected = allVisible.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) allVisible.forEach((id) => next.delete(id));
      else allVisible.forEach((id) => next.add(id));
      return next;
    });
  };
  const selectedCount = selectedIds.size;
  const selectedUrls = (filteredUrls || []).filter((u) => selectedIds.has(u.id));

  const handleCopyAll = async () => {
    const text = selectedUrls.map((u) => getShortUrl(u.custom_url || u.short_url)).join("\n");
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Copied ${selectedUrls.length} links ✂️`);
    } catch {
      toast.error("Copy failed — clipboard unavailable");
    }
  };
  const handleExport = () => exportCsv(selectedCount ? selectedUrls : filteredUrls || []);
  const handleBulkDelete = async () => {
    let failed = 0;
    for (const u of selectedUrls) {
      try {
        await deleteUrl(u.id);
      } catch (e) {
        console.error(e);
        failed += 1;
      }
    }
    const deleted = selectedUrls.length - failed;
    setSelectedIds(new Set());
    setBulkConfirm(false);
    if (user?.id) fnUrls(user.id);
    if (failed) toast.error(`Deleted ${deleted} of ${selectedUrls.length} links (${failed} failed)`);
    else toast.success(`Deleted ${deleted} links`);
  };

  return (
    <div className="flex flex-col gap-8 py-6">
      {loading && <BarLoader width="100%" color={PALETTE.magenta} height={6} />}

      {error && (
        <div className="flex flex-col items-center gap-4 rounded-3xl border-4 border-dashed border-max-orange bg-max-orange/5 p-10 text-center animate-fade-in">
          <AlertTriangle className="h-12 w-12 text-max-orange" />
          <p className="max-w-md text-lg font-medium text-max-orange">{error.message}</p>
          <button
            onClick={() => user?.id && fnUrls(user.id)}
            className="rounded-full border-2 border-max-orange px-6 py-2 font-heading text-sm font-black uppercase tracking-widest text-max-orange transition-colors hover:bg-max-orange/20"
          >
            Try Again
          </button>
        </div>
      )}

      {isEmpty && <EmptyState />}

      {(hasData || loading) && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {loading
            ? STAT_STYLES.map((s, i) => <SkeletonStat key={i} style={s} />)
            : stats.map((stat, i) => {
                const style = STAT_STYLES[i % STAT_STYLES.length];
                const Icon = style.icon;
                return (
                  <div
                    key={stat.title}
                    className={`relative rounded-3xl border-4 ${style.border} ${style.rotate} bg-max-muted/80 p-6 shadow-multi backdrop-blur-sm animate-slide-up`}
                    style={{animationDelay: `${i * 80}ms`}}
                  >
                    <span className="absolute -top-4 right-5 rounded-full border-4 border-dashed border-max-yellow bg-max-bg p-2.5 shadow-glow">
                      <Icon className={`h-6 w-6 stroke-[2.5px] ${style.iconColor}`} />
                    </span>
                    <p className="font-heading text-xs font-black uppercase tracking-widest text-white/60">{stat.title}</p>
                    <p className="mt-1 font-heading text-5xl font-black leading-none tracking-tighter text-gradient">{stat.value}</p>
                    {i === 1 && sparkline.length > 0 && (
                      <div className="mt-3 flex items-end gap-1 h-8">
                        {sparkline.map((d) => {
                          const max = Math.max(...sparkline.map((x) => x.count), 1);
                          const h = (d.count / max) * 100;
                          return <div key={d.date} className="flex-1 rounded-t bg-max-cyan/60" style={{height: `${Math.max(8, h)}%`}} title={`${d.date}: ${d.count}`} />;
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
        </div>
      )}

      {(hasData || loadingClicks) && (
        <div className="rounded-3xl border-4 border-max-purple/30 bg-max-bg/60 p-4 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-xl font-black uppercase tracking-tight text-white">
              Analytics <span className="text-max-cyan">⚡</span>
            </h2>
            <div className="flex gap-1 rounded-full border-2 border-white/10 bg-max-muted p-1">
              {[7, 30, "all"].map((v) => (
                <button
                  key={v}
                  onClick={() => setRange(v)}
                  className={`rounded-full px-4 py-1.5 font-heading text-xs font-black uppercase tracking-widest ${range === v ? "bg-white text-max-bg shadow-glow" : "text-white/60 hover:text-white"}`}
                >
                  {v === "all" ? "All" : `${v}d`}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4">
            {loadingClicks ? (
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="h-64 animate-pulse rounded-3xl bg-white/5" />
                <div className="h-64 animate-pulse rounded-3xl bg-white/5" />
                <div className="h-64 animate-pulse rounded-3xl bg-white/5" />
                <div className="h-64 animate-pulse rounded-3xl bg-white/5" />
              </div>
            ) : (
              <DashboardCharts clicks={clicks || []} urls={urls || []} range={range} />
            )}
          </div>
        </div>
      )}

      {hasData && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-heading text-4xl font-black uppercase tracking-tight text-white text-shadow-double md:text-5xl">
            My <span className="text-gradient">Links</span> 🔗
          </h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => user?.id && fnUrls(user.id)}
              disabled={loading || loadingClicks}
              className="rounded-full border-2 border-dashed border-max-purple p-2.5 text-max-purple transition-all hover:bg-max-purple/20 hover:rotate-180 disabled:opacity-40"
              title="Refresh"
            >
              <RefreshCw className={`h-5 w-5 stroke-[2.5px] ${(loading || loadingClicks) ? "animate-spin" : ""}`} />
            </button>
            <CreateLink />
          </div>
        </div>
      )}

      {hasData && recentUrls.length > 0 && (
        <div className="space-y-3">
          <h2 className="flex items-center gap-2 font-heading text-sm font-black uppercase tracking-widest text-white/50">
            <Clock className="h-4 w-4 stroke-[2.5px] text-max-yellow" /> Recent
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentUrls.map((url, i) => (
              <LinkCard key={url.id} url={url} fetchUrls={() => user?.id && fnUrls(user.id)} index={i} compact />
            ))}
          </div>
        </div>
      )}

      {hasData && (
        <div className="flex flex-col gap-4 rounded-3xl border-4 border-max-purple/30 bg-max-muted/40 p-4 backdrop-blur-sm md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <label htmlFor="link-search" className="sr-only">Search links</label>
            <Input
              id="link-search"
              type="text"
              placeholder="Filter by title, slug or URL..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-12"
            />
            <Filter aria-hidden="true" className="pointer-events-none absolute top-1/2 right-4 h-5 w-5 -translate-y-1/2 stroke-[2.5px] text-max-magenta" />
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-full border-2 border-white/10 bg-max-bg p-1">
              <button
                onClick={() => setViewMode("cards")}
                className={`rounded-full p-2 ${viewMode === "cards" ? "bg-white text-max-bg" : "text-white/60 hover:text-white"}`}
                title="Card view"
                aria-label="Card view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`rounded-full p-2 ${viewMode === "table" ? "bg-white text-max-bg" : "text-white/60 hover:text-white"}`}
                title="Table view"
                aria-label="Table view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="appearance-none rounded-full border-2 border-max-yellow bg-max-bg px-4 py-2 pr-8 font-heading text-xs font-black uppercase tracking-widest text-white focus:outline-none focus:ring-2 focus:ring-max-yellow"
                aria-label="Sort links"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="clicks">Most clicks</option>
                <option value="title">Title A-Z</option>
              </select>
              <ArrowUpDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-max-yellow" />
            </div>
            <Button variant="outline" size="sm" onClick={handleExport} className="rounded-full">
              <Download className="mr-1 h-4 w-4" /> Export
            </Button>
          </div>
        </div>
      )}

      {/* Bulk bar */}
      {hasData && selectedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-max-cyan bg-max-cyan/10 px-5 py-3">
          <span className="flex items-center gap-2 font-heading text-sm font-black uppercase tracking-widest text-max-cyan">
            <CheckSquare className="h-4 w-4" /> {selectedCount} selected
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={handleCopyAll} className="rounded-full">Copy</Button>
            <Button size="sm" variant="outline" onClick={handleExport} className="rounded-full">Export</Button>
            <Button size="sm" variant="destructive" onClick={() => setBulkConfirm(true)} className="rounded-full">
              <Trash2 className="mr-1 h-4 w-4" /> Delete
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>Clear</Button>
          </div>
        </div>
      )}

      {noResults && (
        <div className="rounded-2xl border-2 border-dashed border-white/20 bg-white/5 p-8 text-center text-white/60">
          No links match &ldquo;{searchQuery}&rdquo;.
        </div>
      )}

      {/* Content */}
      {loading && hasData === false && (
        <div className="grid gap-4">
          <SkeletonRow /><SkeletonRow /><SkeletonRow />
        </div>
      )}

      {hasData && viewMode === "table" ? (
        <div className="overflow-hidden rounded-3xl border-4 border-max-muted bg-max-muted/30 backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b-4 border-dashed border-white/10 bg-max-bg/50">
                <tr className="font-heading text-xs font-black uppercase tracking-widest text-white/60">
                  <th className="px-4 py-3">
                    <input type="checkbox" checked={displayUrls.length > 0 && displayUrls.every((u) => selectedIds.has(u.id))} onChange={toggleSelectAll} aria-label="Select all" />
                  </th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Short URL</th>
                  <th className="px-4 py-3">Clicks</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayUrls.map((url, i) => (
                  <tr key={url.id} className="border-b border-white/5 hover:bg-white/5 animate-slide-up" style={{animationDelay: `${i * 30}ms`}}>
                    <td className="px-4 py-3">
                      <input type="checkbox" checked={selectedIds.has(url.id)} onChange={() => toggleSelect(url.id)} aria-label={`Select ${url.title}`} />
                    </td>
                    <td className="px-4 py-3">
                      <a href={`/link/${url.id}`} className="font-heading font-black text-white hover:text-max-cyan">
                        {url.title}
                      </a>
                      <div className="truncate text-xs text-white/50 max-w-[20ch]">{url.original_url}</div>
                    </td>
                    <td className="px-4 py-3">
                      <a href={getShortUrl(url.custom_url || url.short_url)} target="_blank" rel="noreferrer" className="font-bold text-max-cyan hover:underline">
                        {getShortUrl(url.custom_url || url.short_url).replace(/^https?:\/\//, "")}
                      </a>
                    </td>
                    <td className="px-4 py-3 font-black text-max-yellow">{url._clicks}</td>
                    <td className="px-4 py-3 text-sm text-white/60">{new Date(url.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3 flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(getShortUrl(url.custom_url || url.short_url));
                            toast.success("Copied");
                          } catch {
                            toast.error("Copy failed — clipboard unavailable");
                          }
                        }}
                        aria-label="Copy short link"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setConfirmDeleteId(url.id)} className="hover:text-max-orange" aria-label="Delete">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        hasData &&
        displayUrls.map((url, i) => (
          <div key={url.id} className="animate-slide-up flex gap-3 items-start" style={{animationDelay: `${i * 40}ms`}}>
            <input type="checkbox" checked={selectedIds.has(url.id)} onChange={() => toggleSelect(url.id)} className="mt-6" aria-label={`Select ${url.title}`} />
            <div className="flex-1">
              <LinkCard url={url} fetchUrls={() => user?.id && fnUrls(user.id)} index={i} onRequestDelete={(id) => setConfirmDeleteId(id)} />
            </div>
          </div>
        ))
      )}

      {hasMore && (
        <button
          onClick={() => setVisibleCount((c) => c + 6)}
          className="mx-auto rounded-full border-2 border-max-cyan px-8 py-3 font-heading text-sm font-black uppercase tracking-widest text-max-cyan transition-colors hover:bg-max-cyan/20"
        >
          Load more ({filteredUrls.length - visibleCount} remaining)
        </button>
      )}

      {/* Single delete confirm */}
      <Dialog open={!!confirmDeleteId} onOpenChange={(o) => !o && setConfirmDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete link?</DialogTitle>
          </DialogHeader>
          <p className="text-white/70">This will permanently delete the short link and its analytics.</p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmDeleteId(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={async () => {
                try {
                  await deleteUrl(confirmDeleteId);
                } catch (e) {
                  toast.error(e?.message || "Could not delete this link");
                  return;
                }
                setSelectedIds((s) => {
                  const n = new Set(s);
                  n.delete(confirmDeleteId);
                  return n;
                });
                setConfirmDeleteId(null);
                if (user?.id) fnUrls(user.id);
                toast.success("Link deleted");
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk delete confirm */}
      <Dialog open={bulkConfirm} onOpenChange={setBulkConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {selectedCount} links?</DialogTitle>
          </DialogHeader>
          <p className="text-white/70">This cannot be undone. Click data will also be removed.</p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setBulkConfirm(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleBulkDelete}>Delete all</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
