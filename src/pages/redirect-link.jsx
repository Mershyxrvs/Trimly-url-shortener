import {storeClicks} from "@/db/apiClicks";
import {getLongUrl} from "@/db/apiUrls";
import useFetch from "@/hooks/use-fetch";
import NotFoundPage from "@/pages/not-found";
import {useEffect} from "react";
import {useParams} from "react-router-dom";

const RedirectLink = () => {
  const {id} = useParams();

  const {loading, data, error, fn} = useFetch(getLongUrl);

  const {fn: fnStats} = useFetch(storeClicks);

  useEffect(() => {
    fn(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!loading && !error && data) {
      fnStats({id: data.id, originalUrl: data.original_url});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, data, error]);

  /* Unknown or errored lookup — say so instead of spinning forever */
  if (error || (loading === false && !data)) {
    return (
      <NotFoundPage
        title="Link not found"
        message={`The short link "${id}" doesn't exist, was deleted, or expired.`}
      />
    );
  }

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-8">
      <div className="h-20 w-20 animate-spin-slow rounded-full border-8 border-dashed border-max-magenta will-change-transform" />
      <p className="animate-pulse font-display text-4xl tracking-wider text-max-cyan md:text-5xl">
        Redirecting you there... ⚡
      </p>
      <span aria-hidden="true" className="animate-bounce-subtle text-6xl">
        🚀
      </span>
    </div>
  );
};

export default RedirectLink;
