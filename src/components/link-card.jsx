import {Copy, Download, LinkIcon, Trash} from "lucide-react";
import {Link} from "react-router-dom";
import {toast} from "sonner";
import {Button} from "./ui/button";
import useFetch from "@/hooks/use-fetch";
import {deleteUrl} from "@/db/apiUrls";
import {BeatLoader} from "react-spinners";

/* Rotate accents per card — mixed border styles for controlled chaos */
const ACCENTS = [
  {border: "border-max-magenta", shadow: "shadow-multi"},
  {border: "border-dashed border-max-cyan", shadow: "shadow-multi-sm"},
  {border: "border-max-yellow", shadow: "shadow-multi"},
  {border: "border-dashed border-max-orange", shadow: "shadow-multi-sm"},
  {border: "border-double border-max-purple border-8", shadow: "shadow-multi"},
];

const LinkCard = ({url = [], fetchUrls, index = 0, compact = false}) => {
  const downloadImage = () => {
    const imageUrl = url?.qr;
    const fileName = url?.title; // Desired file name for the downloaded image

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

  const {loading: loadingDelete, fn: fnDelete} = useFetch(deleteUrl, url.id);
  const accent = ACCENTS[index % ACCENTS.length];

  if (compact) {
    return (
      <div className={`flex items-center justify-between gap-4 rounded-2xl border-2 ${accent.border} bg-max-muted/60 px-5 py-3 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-multi-sm`}>
        <Link to={`/link/${url?.id}`} className="flex flex-1 flex-col gap-0.5 min-w-0">
          <span className="truncate font-heading text-lg font-black uppercase tracking-tight text-white">
            {url?.title}
          </span>
          <span className="truncate text-sm font-bold text-max-cyan">
            trimly.in/{url?.custom_url || url?.short_url}
          </span>
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            navigator.clipboard.writeText(`https://trimly.in/${url?.short_url}`);
            toast.success("Copied ✂️");
          }}
          className="shrink-0"
        >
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
          https://trimly.in/{url?.custom_url ? url?.custom_url : url.short_url}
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
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            navigator.clipboard.writeText(
              `https://trimly.in/${url?.short_url}`
            );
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
          onClick={() => fnDelete().then(() => fetchUrls())}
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
    </div>
  );
};

export default LinkCard;
