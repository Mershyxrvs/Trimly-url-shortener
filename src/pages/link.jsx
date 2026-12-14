import {Button} from "@/components/ui/button";
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {UrlState} from "@/context";
import {getClicksForUrl} from "@/db/apiClicks";
import {deleteUrl, getUrl} from "@/db/apiUrls";
import useFetch from "@/hooks/use-fetch";
import {Copy, Download, LinkIcon, Trash} from "lucide-react";
import {useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {toast} from "sonner";
import {BarLoader, BeatLoader} from "react-spinners";
import {getShortUrl} from "@/lib/utils";
import {PALETTE} from "@/lib/theme";
import LinkAnalytics from "@/components/link-analytics";

const LinkPage = () => {
  const navigate = useNavigate();
  const {user} = UrlState();
  const {id} = useParams();
  const {
    loading,
    data: url,
    fn,
    error,
  } = useFetch(getUrl);

  const {
    loading: loadingStats,
    data: stats,
    fn: fnStats,
  } = useFetch(getClicksForUrl);

  const [range, setRange] = useState(7);
  const [deleting, setDeleting] = useState(false);

  /* useFetch swallows errors, so awaiting it would navigate away even when the
     delete failed. Call deleteUrl directly and leave the page only on success. */
  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteUrl(id);
      toast.success("Link deleted");
      navigate("/dashboard");
    } catch (e) {
      toast.error(e?.message || "Could not delete this link");
      setDeleting(false);
    }
  };

  const downloadImage = async () => {
    const imageUrl = url?.qr;
    if (!imageUrl) {
      toast.error("No QR code available");
      return;
    }
    try {
      const res = await fetch(imageUrl);
      if (!res.ok) throw new Error("fetch failed");
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = blobUrl;
      const safeTitle = (url?.title || url?.custom_url || url?.short_url || "qr").replace(/[^a-z0-9-_]/gi, "_");
      anchor.download = `${safeTitle}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(imageUrl, "_blank");
      toast.message("Opened QR in new tab");
    }
  };

  useEffect(() => {
    if (id && user?.id) fn({id, user_id: user.id});
  }, [id, user?.id]);

  useEffect(() => {
    if (!error && loading === false && id) fnStats(id);
  }, [loading, error, id]);

  useEffect(() => {
    if (error) navigate("/dashboard");
  }, [error, navigate]);

  let link = "";
  if (url) {
    link = url?.custom_url ? url?.custom_url : url.short_url;
  }
  const shortLink = link ? getShortUrl(link) : "";

  return (
    <>
      {(loading || loadingStats) && (
        <BarLoader className="mb-4" width={"100%"} color={PALETTE.magenta} height={6} />
      )}
      <div className="flex flex-col gap-10 py-6 sm:flex-row sm:justify-between">
        <div className="relative flex flex-col items-start gap-6 sm:w-2/5">
          <span className="font-heading text-4xl font-black uppercase tracking-tight text-white text-shadow-double md:text-5xl">
            {url?.title}
          </span>
          <a
            href={shortLink}
            target="_blank"
            rel="noreferrer"
            className="text-2xl font-bold text-max-cyan underline decoration-wavy decoration-from-font underline-offset-4 transition-colors duration-200 hover:text-max-yellow sm:text-3xl"
          >
            {shortLink}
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
              aria-label="Copy short link"
              onClick={() => {
                navigator.clipboard.writeText(shortLink);
                toast.success("Copied to clipboard ✂️");
              }}
            >
              <Copy className="h-6 w-6 stroke-[2.5px]" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Download QR code"
              onClick={downloadImage}
            >
              <Download className="h-6 w-6 stroke-[2.5px]" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete link"
              onClick={handleDelete}
              disabled={deleting}
              className="hover:bg-max-orange/20 hover:text-max-orange"
            >
              {deleting ? (
                <BeatLoader size={5} color={PALETTE.yellow} />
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-4xl">Stats 📊</CardTitle>
              <div className="flex gap-1 rounded-full border-2 border-white/10 bg-max-bg p-1">
                {[7, 30, "all"].map((v) => (
                  <button
                    key={v}
                    onClick={() => setRange(v)}
                    className={`rounded-full px-3 py-1 text-xs font-black uppercase tracking-widest ${range === v ? "bg-white text-max-bg" : "text-white/60"}`}
                  >
                    {v === "all" ? "All" : `${v}d`}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {loadingStats ? (
              <div className="space-y-4">
                <div className="h-20 animate-pulse rounded-3xl bg-white/5" />
                <div className="h-64 animate-pulse rounded-3xl bg-white/5" />
                <div className="h-64 animate-pulse rounded-3xl bg-white/5" />
              </div>
            ) : (
              <LinkAnalytics stats={stats || []} range={range} />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default LinkPage;
