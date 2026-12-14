import {UAParser} from "ua-parser-js";
import supabase from "./supabase";
import {
  shouldFallback,
  localGetClicksForUrls,
  localGetClicksForUrl,
  localStoreClick,
} from "./localFallback";

export async function getClicksForUrls(urlIds) {
  if (!Array.isArray(urlIds) || urlIds.length === 0) return [];
  try {
    const {data, error} = await supabase
      .from("clicks")
      .select("*")
      .in("url_id", urlIds);

    if (error) {
      console.error("Error fetching clicks:", error);
      if (shouldFallback(error)) return localGetClicksForUrls(urlIds);
      return [];
    }

    // Merge remote + offline-only local clicks (see dedupe note below)
    return [...(data ?? []), ...dedupeLocal(localGetClicksForUrls(urlIds), data ?? [])];
  } catch (e) {
    if (shouldFallback(e)) return localGetClicksForUrls(urlIds);
    return [];
  }
}

export async function getClicksForUrl(url_id) {
  try {
    const {data, error} = await supabase
      .from("clicks")
      .select("*")
      .eq("url_id", url_id);

    if (error) {
      console.error(error);
      if (shouldFallback(error)) return localGetClicksForUrl(url_id);
      throw new Error("Unable to load Stats");
    }

    return [...(data ?? []), ...dedupeLocal(localGetClicksForUrl(url_id), data ?? [])];
  } catch (e) {
    if (shouldFallback(e)) return localGetClicksForUrl(url_id);
    throw e;
  }
}

/*
 * Offline clicks are stored locally ONLY when the remote insert fails, so
 * normally the stores are disjoint. Legacy builds also stored a local copy
 * of every successful remote click — drop local rows that match a remote
 * row on the same fields within a 5s window so old data stops double-counting.
 */
function dedupeLocal(localClicks, remoteClicks) {
  return localClicks.filter(
    (local) =>
      !remoteClicks.some(
        (remote) =>
          remote.url_id === local.url_id &&
          remote.city === local.city &&
          remote.country === local.country &&
          remote.device === local.device &&
          Math.abs(new Date(remote.created_at) - new Date(local.created_at)) < 5000
      )
  );
}

/* Hard ceiling on how long a visitor waits before being redirected.
   Beyond this we skip the click record rather than hang the redirect. */
const CLICK_RECORDING_TIMEOUT_MS = 2000;

async function getGeo() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLICK_RECORDING_TIMEOUT_MS);

  try {
    const res = await fetch("https://ipapi.co/json", {
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`geo lookup failed (${res.status})`);

    const {city, country_name: country} = await res.json();
    return {city: city || "Unknown", country: country || "Unknown"};
  } catch {
    /* Geo data is nice-to-have — never let it block or kill the redirect */
    return {city: "Unknown", country: "Unknown"};
  } finally {
    clearTimeout(timer);
  }
}

export const storeClicks = async ({id, originalUrl}) => {
  // Always redirect even if click recording fails or id missing
  const doRedirect = () => {
    if (originalUrl) window.location.replace(originalUrl);
  };

  if (!id || !originalUrl) {
    doRedirect();
    return;
  }

  const device = new UAParser().getResult().type || "desktop";

  const recordClick = async () => {
    let city = "Unknown";
    let country = "Unknown";
    try {
      ({city, country} = await getGeo());
      const {error} = await supabase.from("clicks").insert({
        url_id: id,
        city,
        country,
        device,
      });
      if (error) throw error;
      // Success → remote only. Storing locally too double-counted every
      // click in the merged reads above; local is for offline failures.
    } catch (error) {
      console.error("Error recording click:", error);
      try {
        localStoreClick({url_id: id, city, country, device});
      } catch (_e) {
        // last-resort local store failed too — visitor still redirects
      }
    }
  };

  /* Redirect as soon as recording finishes — or at the timeout, whichever
     comes first. The visitor is never held hostage by analytics. */
  await Promise.race([
    recordClick(),
    new Promise((resolve) => setTimeout(resolve, CLICK_RECORDING_TIMEOUT_MS)),
  ]);

  doRedirect();
};
