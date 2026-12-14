import {Copy, Download, LinkIcon, Trash} from "lucide-react";
import {Link} from "react-router-dom";
import {toast} from "sonner";
import {Button} from "./ui/button";
import useFetch from "@/hooks/use-fetch";
import {deleteUrl} from "@/db/apiUrls";
import {BeatLoader} from "react-spinners";
import {getShortUrl, getShortHostLabel} from "@/lib/utils";
import {PALETTE} from "@/lib/theme";

/* Rotate accents per card — mixed border styles for controlled chaos */
const ACCENTS = [
  {border: "border-max-magenta", shadow: "shadow-multi"},
  {border: "border-dashed border-max-cyan", shadow: "shadow-multi-sm"},
  {border: "border-max-yellow", shadow: "shadow-multi"},
  {border: "border-dashed border-max-orange", shadow: "shadow-multi-sm"},
  {border: "border-double border-max-purple border-8", shadow: "shadow-multi"},
];

const LinkCard = ({url = [], fetchUrls, index = 0, compact = false, onRequestDelete}) => {
  const displaySlug = url?.custom_url || url?.short_url || "";
  const shortLink = getShortUrl(displaySlug);
  const hostLabel = getShortHostLabel();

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
      const safeTitle = (url?.title || displaySlug || "qr").replace(/[^a-z0-9-_]/gi, "_");
      anchor.download = `${safeTitle}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(blobUrl);
    } catch {
      // Fallback: open in new tab if blob fetch blocked by CORS
      window.open(imageUrl, "_blank");
      toast.message("Opened QR in new tab — save it from there");
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shortLink);
      toast.success("Copied to clipboard ✂️");
    } catch {
      toast.error("Copy failed");
    }
  };

  const {loading: loadingDelete, fn: fnDelete} = useFetch(deleteUrl);
  const accent = ACCENTS[index % ACCENTS.length];

  if (compact) {
    return (
      <div className={`flex items-center justify-between gap-4 rounded-2xl border-2 ${accent.border} bg-max-muted/60 px-5 py-3 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-multi-sm`}>
        <Link to={`/link/${url?.id}`} className="flex flex-1 flex-col gap-0.5 min-w-0">
          <span className="truncate font-heading text-lg font-black uppercase tracking-tight text-white">
            {url?.title}
          </span>
          <span className="truncate text-sm font-bold text-max-cyan">
            {hostLabel}/{url?.custom_url || url?.short_url}
          </span>
        </Link>
        <Button variant="ghost" size="icon" onClick={handleCopy} className="shrink-0" aria-label="Copy link">
          <Copy className="h-4 w-4 stroke-[2.5px]" />
        </Button>
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col gap-5 rounded-3xl border-4 ${accent.border} ${accent.shadow} bg-max-muted/80 p-5 backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:rotate-[0.5deg] hover:shadow-multi-lg md:flex-row`}
    >
      {url?.qr && (
        <img
          src={url?.qr}
          className="h-32 self-start rounded-2xl border-4 border-dashed border-max-cyan bg-white/95 object-contain p-1"
          alt="qr code"
        />
      )}
      <Link to={`/link/${url?.id}`} className="flex flex-1 flex-col gap-1">
        <span className="font-heading text-2xl font-black uppercase tracking-tight text-white text-shadow-single md:text-3xl">
          {url?.title}
        </span>
        <span className="text-xl font-bold text-max-cyan hover:underline">
          {shortLink}
        </span>
        <span className="flex items-center gap-1 break-all text-white/70 hover:text-white">
          <LinkIcon className="h-4 w-4 shrink-0 stroke-[2.5px] text-max-purple" />
          {url?.original_url}
        </span>
        <span className="flex flex-1 items-end text-sm font-medium text-white/50">
          {new Date(url?.created_at).toLocaleString()}
        </span>
      </Link>
      <div className="flex gap-2 self-end md:self-center">
        <Button variant="ghost" size="icon" onClick={handleCopy} aria-label="Copy link">
          <Copy className="h-6 w-6 stroke-[2.5px]" />
        </Button>
        <Button variant="ghost" size="icon" onClick={downloadImage} aria-label="Download QR">
          <Download className="h-6 w-6 stroke-[2.5px]" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            if (onRequestDelete) onRequestDelete(url.id);
            else fnDelete(url.id).then(() => fetchUrls?.());
          }}
          disabled={loadingDelete}
          className="hover:bg-max-orange/20 hover:text-max-orange"
          aria-label="Delete link"
        >
          {loadingDelete ? (
            <BeatLoader size={5} color={PALETTE.yellow} />
          ) : (
            <Trash className="h-6 w-6 stroke-[2.5px]" />
          )}
        </Button>
      </div>
    </div>
  );
};

export default LinkCard;
