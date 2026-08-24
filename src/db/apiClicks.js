import {UAParser} from "ua-parser-js";
import supabase from "./supabase";

export async function getClicksForUrls(urlIds) {
  const {data, error} = await supabase
    .from("clicks")
    .select("*")
    .in("url_id", urlIds);

  if (error) {
    console.error("Error fetching clicks:", error);
    return null;
  }

  return data;
}

export async function getClicksForUrl(url_id) {
  const {data, error} = await supabase
    .from("clicks")
    .select("*")
    .eq("url_id", url_id);

  if (error) {
    console.error(error);
    throw new Error("Unable to load Stats");
  }

  return data;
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
  if (!id || !originalUrl) return;

  const device = new UAParser().getResult().type || "desktop";

  const recordClick = async () => {
    try {
      const {city, country} = await getGeo();
      await supabase.from("clicks").insert({
        url_id: id,
        city,
        country,
        device,
      });
    } catch (error) {
      console.error("Error recording click:", error);
    }
  };

  /* Redirect as soon as recording finishes — or at the timeout, whichever
     comes first. The visitor is never held hostage by analytics. */
  await Promise.race([
    recordClick(),
    new Promise((resolve) => setTimeout(resolve, CLICK_RECORDING_TIMEOUT_MS)),
  ]);

  window.location.href = originalUrl;
};
