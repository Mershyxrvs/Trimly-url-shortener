// Local fallback when Supabase tables are not set up (PGRST205/42P01) or key invalid.
// Stores urls/clicks in localStorage so shortening still works offline.
// Shape mirrors Supabase rows so UI needs no changes.

const URLS_KEY = "trimly_local_urls";
const CLICKS_KEY = "trimly_local_clicks";

function loadUrls() {
  try {
    const raw = localStorage.getItem(URLS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_e) {
    return [];
  }
}

function saveUrls(urls) {
  localStorage.setItem(URLS_KEY, JSON.stringify(urls));
}

function loadClicks() {
  try {
    const raw = localStorage.getItem(CLICKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_e) {
    return [];
  }
}

function saveClicks(clicks) {
  localStorage.setItem(CLICKS_KEY, JSON.stringify(clicks));
}

export function isMissingTableError(error) {
  if (!error) return false;
  const code = error.code || "";
  const msg = (error.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("schema cache") ||
    msg.includes("could not find the table") ||
    msg.includes("relation") && msg.includes("does not exist")
  );
}

export function isAuthKeyError(error) {
  const msg = (error.message || "").toLowerCase();
  const code = error.code || "";
  return (
    code === "401" ||
    msg.includes("invalid api key") ||
    msg.includes("unauthorized") ||
    msg.includes("jwt") ||
    msg.includes("apikey")
  );
}

export function isNetworkError(error) {
  if (!error) return false;
  const msg = (error.message || String(error)).toLowerCase();
  return (
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("load failed") ||
    msg.includes("network request failed")
  );
}

export function shouldFallback(error) {
  return isMissingTableError(error) || isAuthKeyError(error) || isNetworkError(error);
}

// --- URLs ---

export function localGetUrls(user_id) {
  return loadUrls()
    .filter((u) => u.user_id === user_id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export function localGetUrl({id, user_id}) {
  const found = loadUrls().find((u) => u.id === id && u.user_id === user_id);
  if (!found) throw new Error("Short Url not found");
  return found;
}

export function localGetLongUrl(code) {
  const raw = String(code || "").trim().toLowerCase();
  if (!raw) return null;
  const urls = loadUrls();
  return (
    urls.find((u) => u.short_url === raw || (u.custom_url && u.custom_url === raw)) || null
  );
}

export function localIsCodeTaken(code) {
  const safe = String(code).toLowerCase();
  return loadUrls().some((u) => u.short_url === safe || u.custom_url === safe);
}

export async function localCreateUrlFull({title, longUrl, customUrl, user_id, short_url}, qrcodeBlob) {
  const urls = loadUrls();
  const custom = customUrl ? String(customUrl).trim().toLowerCase() : null;
  if (custom && urls.some((u) => u.custom_url === custom || u.short_url === custom)) {
    throw new Error("That custom link is already taken");
  }
  if (urls.some((u) => u.short_url === short_url)) {
    throw new Error("That custom link is already taken");
  }
  let qr = null;
  if (qrcodeBlob) {
    try {
      qr = await blobToDataUrl(qrcodeBlob);
    } catch (_e) {
      qr = null;
    }
  }
  const newUrl = {
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    title,
    user_id,
    original_url: longUrl,
    custom_url: custom,
    short_url,
    qr,
  };
  urls.push(newUrl);
  saveUrls(urls);
  return [newUrl];
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function localDeleteUrl(id) {
  const urls = loadUrls();
  const idx = urls.findIndex((u) => u.id === id);
  if (idx !== -1) {
    urls.splice(idx, 1);
    saveUrls(urls);
    // also delete related clicks
    const clicks = loadClicks().filter((c) => c.url_id !== id);
    saveClicks(clicks);
  }
  return null;
}

// --- Clicks ---

export function localGetClicksForUrls(urlIds) {
  if (!Array.isArray(urlIds) || urlIds.length === 0) return [];
  const clicks = loadClicks();
  return clicks.filter((c) => urlIds.includes(c.url_id));
}

export function localGetClicksForUrl(url_id) {
  return loadClicks().filter((c) => c.url_id === url_id);
}

export function localStoreClick({url_id, city, country, device}) {
  const clicks = loadClicks();
  clicks.push({
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    url_id,
    city: city || "Unknown",
    country: country || "Unknown",
    device: device || "desktop",
  });
  saveClicks(clicks);
}

export function clearLocalData() {
  localStorage.removeItem(URLS_KEY);
  localStorage.removeItem(CLICKS_KEY);
}
