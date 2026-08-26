import {useEffect, useState} from "react";
import {BarLoader} from "react-spinners";
import {Filter, MousePointerClick, Link2, RefreshCw, Clock, AlertTriangle} from "lucide-react";

import {Input} from "@/components/ui/input";
import {CreateLink} from "@/components/create-link";
import LinkCard from "@/components/link-card";
import EmptyState from "@/components/empty-state";

import useFetch from "@/hooks/use-fetch";

import {getUrls} from "@/db/apiUrls";
import {getClicksForUrls} from "@/db/apiClicks";
import {UrlState} from "@/context";

/* Stat card accents — rotate through the 5-color system */
const STAT_STYLES = [
  {border: "border-max-magenta", icon: Link2, iconBg: "bg-max-magenta/20", iconColor: "text-max-magenta", rotate: "-rotate-1"},
  {border: "border-max-cyan", icon: MousePointerClick, iconBg: "bg-max-cyan/20", iconColor: "text-max-cyan", rotate: "rotate-1 sm:translate-y-4"},
];

const SkeletonStat = ({style}) => (
  <div
    className={`relative rounded-3xl border-4 ${style.border} ${style.rotate} bg-max-muted/80 p-8 shadow-multi backdrop-blur-sm`}
  >
    <span className={`absolute -top-5 right-6 rounded-full border-4 border-dashed border-max-yellow bg-max-bg p-3 shadow-glow`}>
      <div className="h-7 w-7 animate-pulse rounded bg-white/20" />
    </span>
    <div className="h-4 w-28 animate-pulse rounded bg-white/10" />
    <div className="mt-3 h-12 w-20 animate-pulse rounded bg-white/10" />
  </div>
);

const Dashboard = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const {user} = UrlState();
  const {loading, error, data: urls, fn: fnUrls} = useFetch(getUrls, user.id);
  const {
    loading: loadingClicks,
    data: clicks,
    fn: fnClicks,
  } = useFetch(
    getClicksForUrls,
    urls?.map((url) => url.id)
  );

  useEffect(() => {
    fnUrls();
  }, []);

  const filteredUrls = urls?.filter((url) =>
    url.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    if (urls?.length) fnClicks();
  }, [urls?.length]);

  const stats = [
    {title: "Links Created", value: urls?.length ?? 0},
    {title: "Total Clicks", value: clicks?.length ?? 0},
  ];

  const isEmpty = !loading && !error && urls?.length === 0;
  const hasData = !loading && !error && urls?.length > 0;
  const recentUrls = hasData
    ? [...urls].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 3)
    : [];

  return (
    <div className="flex flex-col gap-10 py-6">
      {/* Loading bar */}
      {loading && (
        <BarLoader width={"100%"} color="#FF3AF2" height={6} />
      )}

      {/* Error state */}
      {error && (
        <div className="flex flex-col items-center gap-4 rounded-3xl border-4 border-dashed border-max-orange bg-max-orange/5 p-10 text-center animate-fade-in">
          <AlertTriangle className="h-12 w-12 text-max-orange" />
          <p className="max-w-md text-lg font-medium text-max-orange">
            {error.message}
          </p>
          <button
            onClick={() => fnUrls()}
            className="rounded-full border-2 border-max-orange px-6 py-2 font-heading text-sm font-black uppercase tracking-widest text-max-orange transition-colors hover:bg-max-orange/20"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty state */}
      {isEmpty && <EmptyState />}

      {/* Stats — only when data exists or loading */}
      {(hasData || loading) && (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
          {loading
            ? STAT_STYLES.map((style, i) => <SkeletonStat key={i} style={style} />)
            : stats.map((stat, i) => {
                const style = STAT_STYLES[i % STAT_STYLES.length];
                const Icon = style.icon;
                return (
                  <div
                    key={stat.title}
                    className={`relative rounded-3xl border-4 ${style.border} ${style.rotate} bg-max-muted/80 p-8 shadow-multi backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-multi-lg animate-slide-up`}
                    style={{animationDelay: `${i * 100}ms`}}
                  >
                    <span className={`absolute -top-5 right-6 rounded-full border-4 border-dashed border-max-yellow bg-max-bg p-3 shadow-glow`}>
                      <Icon className={`h-7 w-7 stroke-[2.5px] ${style.iconColor}`} />
                    </span>
                    <p className="font-heading text-sm font-black uppercase tracking-widest text-white/60">
                      {stat.title}
                    </p>
                    <p className="mt-2 font-heading text-6xl font-black leading-none tracking-tighter text-gradient">
                      {stat.value}
                    </p>
                  </div>
                );
              })}
        </div>
      )}

      {/* Header row — only when data exists */}
      {hasData && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-heading text-4xl font-black uppercase tracking-tight text-white text-shadow-double md:text-5xl">
            My{" "}
            <span className="text-gradient">Links</span>{" "}
            🔗
          </h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => fnUrls()}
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

      {/* Recent links — top 3 */}
      {hasData && recentUrls.length > 0 && (
        <div className="space-y-4">
          <h2 className="flex items-center gap-2 font-heading text-lg font-black uppercase tracking-widest text-white/50">
            <Clock className="h-5 w-5 stroke-[2.5px] text-max-yellow" />
            Recent
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentUrls.map((url, i) => (
              <LinkCard key={url.id} url={url} fetchUrls={fnUrls} index={i} compact />
            ))}
          </div>
        </div>
      )}

      {/* Search — only when data exists */}
      {hasData && (
        <div className="relative">
          <Input
            type="text"
            placeholder="Filter Links..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Filter
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-6 h-6 w-6 -translate-y-1/2 stroke-[2.5px] text-max-magenta"
          />
        </div>
      )}

      {/* Link cards — staggered entrance */}
      {hasData &&
        (filteredUrls || []).map((url, i) => (
          <div
            key={url.id}
            className="animate-slide-up"
            style={{animationDelay: `${i * 60}ms`}}
          >
            <LinkCard url={url} fetchUrls={fnUrls} index={i} />
          </div>
        ))}
    </div>
  );
};

export default Dashboard;
