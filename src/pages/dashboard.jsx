import {useEffect, useState} from "react";
import {BarLoader} from "react-spinners";
import {Filter, MousePointerClick, Link2} from "lucide-react";

import {Input} from "@/components/ui/input";
import {CreateLink} from "@/components/create-link";
import LinkCard from "@/components/link-card";
import Error from "@/components/error";

import useFetch from "@/hooks/use-fetch";

import {getUrls} from "@/db/apiUrls";
import {getClicksForUrls} from "@/db/apiClicks";
import {UrlState} from "@/context";

/* Stat card accents — rotate through the 5-color system */
const STAT_STYLES = [
  {border: "border-max-magenta", icon: Link2, iconBg: "bg-max-magenta/20", iconColor: "text-max-magenta", rotate: "-rotate-1"},
  {border: "border-max-cyan", icon: MousePointerClick, iconBg: "bg-max-cyan/20", iconColor: "text-max-cyan", rotate: "rotate-1 sm:translate-y-4"},
];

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

  return (
    <div className="flex flex-col gap-10 py-6">
      {(loading || loadingClicks) && (
        <BarLoader width={"100%"} color="#FF3AF2" height={6} />
      )}

      {/* Stats — deliberately off-grid */}
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
        {stats.map((stat, i) => {
          const style = STAT_STYLES[i % STAT_STYLES.length];
          const Icon = style.icon;
          return (
            <div
              key={stat.title}
              className={`relative rounded-3xl border-4 ${style.border} ${style.rotate} bg-max-muted/80 p-8 shadow-multi backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-multi-lg`}
            >
              <span
                className={`absolute -top-5 right-6 rounded-full border-4 border-dashed border-max-yellow bg-max-bg p-3 shadow-glow`}
              >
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

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-4xl font-black uppercase tracking-tight text-white text-shadow-double md:text-5xl">
          My{" "}
          <span className="text-gradient">
            Links
          </span>{" "}
          🔗
        </h1>
        <CreateLink />
      </div>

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
      {error && <Error message={error?.message} />}
      {(filteredUrls || []).map((url, i) => (
        <LinkCard key={i} url={url} fetchUrls={fnUrls} index={i} />
      ))}
    </div>
  );
};

export default Dashboard;
