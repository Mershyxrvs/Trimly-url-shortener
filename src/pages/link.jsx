import DeviceStats from "@/components/device-stats";
import Location from "@/components/location-stats";
import {Button} from "@/components/ui/button";
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {UrlState} from "@/context";
import {getClicksForUrl} from "@/db/apiClicks";
import {deleteUrl, getUrl} from "@/db/apiUrls";
import useFetch from "@/hooks/use-fetch";
import {Copy, Download, LinkIcon, Trash} from "lucide-react";
import {useEffect} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {toast} from "sonner";
import {BarLoader, BeatLoader} from "react-spinners";

const LinkPage = () => {
  const downloadImage = () => {
    const imageUrl = url?.qr;
    const fileName = url?.title;

    // Create an anchor element
    const anchor = document.createElement("a");
    anchor.href = imageUrl;
    anchor.download = fileName;

    // Append the anchor to the body
    document.body.appendChild(anchor);

    // Trigger the download by simulating a click event
    anchor.click();

    // Remove the anchor from the document
    document.body.removeChild(anchor);
  };
  const navigate = useNavigate();
  const {user} = UrlState();
  const {id} = useParams();
  const {
    loading,
    data: url,
    fn,
    error,
  } = useFetch(getUrl, {id, user_id: user?.id});

  const {
    loading: loadingStats,
    data: stats,
    fn: fnStats,
  } = useFetch(getClicksForUrl, id);

  const {loading: loadingDelete, fn: fnDelete} = useFetch(deleteUrl, id);

  useEffect(() => {
    fn();
  }, []);

  useEffect(() => {
    if (!error && loading === false) fnStats();
  }, [loading, error]);

  useEffect(() => {
    if (error) navigate("/dashboard");
  }, [error, navigate]);

  let link = "";
  if (url) {
    link = url?.custom_url ? url?.custom_url : url.short_url;
  }

  return (
    <>
      {(loading || loadingStats) && (
        <BarLoader className="mb-4" width={"100%"} color="#FF3AF2" height={6} />
      )}
      <div className="flex flex-col gap-10 py-6 sm:flex-row sm:justify-between">
        <div className="relative flex flex-col items-start gap-6 sm:w-2/5">
          <span className="font-heading text-4xl font-black uppercase tracking-tight text-white text-shadow-double md:text-5xl">
            {url?.title}
          </span>
          <a
            href={`https://trimly.in/${link}`}
            target="_blank"
            rel="noreferrer"
            className="text-2xl font-bold text-max-cyan underline decoration-wavy decoration-from-font underline-offset-4 transition-colors duration-200 hover:text-max-yellow sm:text-3xl"
          >
            https://trimly.in/{link}
          </a>
          <a
            href={url?.original_url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 break-all font-medium text-white/70 transition-colors hover:text-white"
          >
            <LinkIcon className="h-4 w-4 shrink-0 stroke-[2.5px] text-max-purple" />
            {url?.original_url}
          </a>
          <span className="text-sm font-medium text-white/50">
            {new Date(url?.created_at).toLocaleString()}
          </span>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                navigator.clipboard.writeText(`https://trimly.in/${link}`);
                toast.success("Copied to clipboard ✂️");
              }}
            >
              <Copy className="h-6 w-6 stroke-[2.5px]" />
            </Button>
            <Button variant="ghost" size="icon" onClick={downloadImage}>
              <Download className="h-6 w-6 stroke-[2.5px]" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                fnDelete().then(() => {
                  navigate("/dashboard");
                })
              }
              disabled={loadingDelete}
              className="hover:bg-max-orange/20 hover:text-max-orange"
            >
              {loadingDelete ? (
                <BeatLoader size={5} color="#FFE600" />
              ) : (
                <Trash className="h-6 w-6 stroke-[2.5px]" />
              )}
            </Button>
          </div>
          {url?.qr && (
            <img
              src={url?.qr}
              className="w-full self-center rounded-3xl border-8 border-dashed border-max-yellow bg-white p-2 object-contain shadow-multi sm:self-start"
              alt="qr code"
            />
          )}
        </div>

        <Card className="border-max-cyan shadow-multi-lg sm:w-3/5">
          <CardHeader className="border-b-4 border-dashed border-max-orange/70">
            <CardTitle className="text-4xl">Stats 📊</CardTitle>
          </CardHeader>
          {stats && stats.length ? (
            <CardContent className="flex flex-col gap-8 pt-6">
              <div className="rounded-3xl border-4 border-max-orange bg-max-bg/50 p-6">
                <p className="font-heading text-sm font-black uppercase tracking-widest text-white/60">
                  Total Clicks
                </p>
                <p className="mt-1 font-heading text-5xl font-black leading-none tracking-tighter text-gradient">
                  {stats?.length}
                </p>
              </div>

              <div>
                <h4 className="mb-4 font-heading text-2xl font-black uppercase tracking-tight text-max-magenta text-shadow-single">
                  Location Data 📍
                </h4>
                <Location stats={stats} />
              </div>

              <div>
                <h4 className="mb-4 font-heading text-2xl font-black uppercase tracking-tight text-max-cyan text-shadow-single">
                  Device Info 📱
                </h4>
                <DeviceStats stats={stats} />
              </div>
            </CardContent>
          ) : (
            <CardContent className="pt-6">
              {loadingStats === false
                ? "No Statistics yet"
                : "Loading Statistics.."}
            </CardContent>
          )}
        </Card>
      </div>
    </>
  );
};

export default LinkPage;
