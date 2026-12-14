import supabase from "./supabase";
import {
  shouldFallback,
  localGetUrls,
  localGetUrl,
  localGetLongUrl,
  localIsCodeTaken,
  localCreateUrlFull,
  localDeleteUrl,
} from "./localFallback";

/* Codes that would shadow app routes or are otherwise off-limits */
export const RESERVED_CODES = new Set([
  "auth",
  "dashboard",
  "link",
  "api",
  "admin",
  "login",
  "signup",
  "404",
]);

/** Escape backslashes and double-quotes for PostgREST `or` filter values */
function escapeOrValue(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

/* Unambiguous alphabet — no 0/O/1/l so codes survive hand-typing */
const CODE_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
const SHORT_CODE_LENGTH = 7;

export async function getUrls(user_id) {
  if (!user_id) throw new Error("Missing user id");
  try {
    let {data, error} = await supabase
      .from("urls")
      .select("*")
      .eq("user_id", user_id)
      .order("created_at", {ascending: false});

    if (error) {
      console.error("getUrls error:", error);
      if (shouldFallback(error)) {
        console.warn("Falling back to local storage for getUrls");
        return localGetUrls(user_id);
      }
      const msg = error.message || "";
      throw new Error(`Unable to load URLs: ${msg || error.code || "unknown error"}`);
    }

    // Merge in locally-created links Supabase doesn't know about yet —
    // otherwise they vanish from the dashboard as soon as it is reachable.
    const remoteIds = new Set((data ?? []).map((u) => u.id));
    const localOnly = localGetUrls(user_id).filter((u) => !remoteIds.has(u.id));
    return [...(data ?? []), ...localOnly].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );
  } catch (e) {
    // Network / missing client
    if (shouldFallback(e) || e.message?.includes("Failed to fetch")) {
      console.warn("Supabase unreachable, using local fallback for getUrls");
      return localGetUrls(user_id);
    }
    throw e;
  }
}

export async function getUrl({id, user_id}) {
  try {
    const {data, error} = await supabase
      .from("urls")
      .select("*")
      .eq("id", id)
      .eq("user_id", user_id)
      .single();

    if (error) {
      console.error("getUrl error:", error);
      if (shouldFallback(error)) {
        return localGetUrl({id, user_id});
      }
      if (error.code === "PGRST116" || error.code === "PGRST205") {
        // try local as well before giving up
        try {
          return localGetUrl({id, user_id});
        } catch {
          throw new Error("Short Url not found");
        }
      }
      throw new Error(`Short Url not found: ${error.message || error.code}`);
    }

    return data;
  } catch (e) {
    if (shouldFallback(e) || e.message?.includes("Short Url not found")) {
      try {
        return localGetUrl({id, user_id});
      } catch (_inner) {
        // local fallback also failed
      }
    }
    throw e;
  }
}

export async function getLongUrl(id) {
  const raw = String(id || "").trim().toLowerCase();
  if (!raw) return null;
  try {
    const code = escapeOrValue(raw);
    const {data, error} = await supabase
      .from("urls")
      .select("id, original_url")
      .or(`short_url.eq."${code}",custom_url.eq."${code}"`)
      .maybeSingle();

    if (error) {
      console.error("Error fetching short link:", error);
      if (shouldFallback(error)) {
        const local = localGetLongUrl(raw);
        return local ? {id: local.id, original_url: local.original_url} : null;
      }
      return null;
    }

    if (data) return data;
    // Not found in Supabase, check local fallback as well
    const local = localGetLongUrl(raw);
    return local ? {id: local.id, original_url: local.original_url} : null;
  } catch (e) {
    if (shouldFallback(e)) {
      const local = localGetLongUrl(raw);
      return local ? {id: local.id, original_url: local.original_url} : null;
    }
    return null;
  }
}

function randomCode(length) {
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  let code = "";
  for (let i = 0; i < length; i++) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

async function isCodeTaken(code) {
  const safe = escapeOrValue(String(code).toLowerCase());
  try {
    const {data, error} = await supabase
      .from("urls")
      .select("id")
      .or(`short_url.eq."${safe}",custom_url.eq."${safe}"`)
      .maybeSingle();

    if (error) {
      console.error("isCodeTaken error:", error);
      if (shouldFallback(error)) {
        return localIsCodeTaken(safe);
      }
      const m = error.message || "";
      throw new Error(`Unable to verify link availability: ${m || error.code}`);
    }
    if (data) return true;
    // Also check local for conflicts (keeps codes unique across both stores)
    return localIsCodeTaken(safe);
  } catch (e) {
    if (shouldFallback(e)) return localIsCodeTaken(safe);
    throw e;
  }
}

async function generateUniqueShortCode(maxAttempts = 5) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const code = randomCode(SHORT_CODE_LENGTH);
    if (!(await isCodeTaken(code))) return code;
  }
  throw new Error(
    "Could not generate a unique short code. Please try again."
  );
}

async function assertCustomUrlAvailable(customUrl) {
  const custom = String(customUrl || "").trim().toLowerCase();

  if (!custom) return null;
  if (RESERVED_CODES.has(custom)) {
    throw new Error(`"${custom}" is reserved. Pick another custom link.`);
  }
  if (await isCodeTaken(custom)) {
    throw new Error("That custom link is already taken");
  }
  return custom;
}

export async function createUrl({title, longUrl, customUrl, user_id}, qrcode) {
  if (!title || !longUrl || !user_id) throw new Error("Missing required fields");
  const custom = await assertCustomUrlAvailable(customUrl);
  const short_url = await generateUniqueShortCode();

  // Try Supabase first, fallback to localStorage if tables missing/key invalid
  try {
    const {data, error} = await supabase
      .from("urls")
      .insert([
        {
          title,
          user_id,
          original_url: longUrl,
          custom_url: custom,
          short_url,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("createUrl insert error:", error);
      if (shouldFallback(error)) {
        console.warn("Supabase tables missing/key invalid — creating link locally");
        return await localCreateUrlFull({title, longUrl, customUrl: custom, user_id, short_url}, qrcode);
      }
      const m = error.message || "";
      if (error.code === "23505") {
        throw new Error("That custom link is already taken");
      }
      if (/row-level security|permission denied|not authorized/i.test(m)) {
        throw new Error(`Permission denied — check RLS policies (are you logged in?): ${m}`);
      }
      throw new Error(`Error creating short URL: ${m || error.code || "insert failed"}`);
    }

    // Supabase insert succeeded — try QR upload (best-effort)
    const fileNameScoped = `${user_id}/qr-${short_url}.png`;
    const fileNameLegacy = `qr-${short_url}.png`;
    let qr = null;
    let uploadedPath = null;
    if (qrcode) {
      let storageError = null;
      let result = await supabase.storage
        .from("qrs")
        .upload(fileNameScoped, qrcode, {contentType: "image/png", upsert: false});
      storageError = result.error;
      if (!storageError) uploadedPath = fileNameScoped;
      else {
        console.warn("QR scoped upload failed, trying legacy path:", storageError.message);
        const retry = await supabase.storage
          .from("qrs")
          .upload(fileNameLegacy, qrcode, {contentType: "image/png", upsert: false});
        if (!retry.error) {
          uploadedPath = fileNameLegacy;
          storageError = null;
        } else {
          console.warn("QR legacy upload also failed:", retry.error.message);
          storageError = retry.error;
        }
      }
      if (storageError) {
        console.warn("QR upload failed — link still created without QR:", storageError.message);
        return [{...data, qr: null}];
      }
      const {
        data: {publicUrl},
      } = supabase.storage.from("qrs").getPublicUrl(uploadedPath);
      qr = publicUrl;
      const {data: updated, error: updateError} = await supabase
        .from("urls")
        .update({qr})
        .eq("id", data.id)
        .select();
      if (updateError) {
        // QR is best-effort (PROCESS.md: QR must never break link creation):
        // keep the link, but report qr:null — the DB row has no QR URL, so
        // returning `qr` here would make it vanish on reload anyway.
        console.warn("Failed to save QR URL, returning link without QR");
        return [{...data, qr: null}];
      }
      return updated ?? [{...data, qr}];
    }
    return [{...data, qr: null}];
  } catch (e) {
    if (shouldFallback(e) || e.message?.includes("Failed to fetch")) {
      console.warn("Supabase unreachable for createUrl — using local fallback", e.message);
      return await localCreateUrlFull({title, longUrl, customUrl: custom, user_id, short_url}, qrcode);
    }
    throw e;
  }
}

export async function deleteUrl(id) {
  try {
    const {data: row} = await supabase
      .from("urls")
      .select("qr")
      .eq("id", id)
      .maybeSingle();

    const {data, error} = await supabase.from("urls").delete().eq("id", id);

    if (error) {
      console.error("deleteUrl error:", error);
      if (shouldFallback(error)) {
        return localDeleteUrl(id);
      }
      throw new Error("Unable to delete Url");
    }

    // Try local as well to keep stores in sync
    try {
      localDeleteUrl(id);
    } catch (_e) {
      // ignore local delete failure
    }

    /* Best-effort storage cleanup — don't fail the UX over it */
    if (row?.qr) {
      const marker = "/qrs/";
      const idx = row.qr.indexOf(marker);
      const filePath = idx !== -1 ? row.qr.slice(idx + marker.length) : row.qr.split("/").pop();
      try {
        const decoded = decodeURIComponent(filePath.split("?")[0]);
        const {error: removeError} = await supabase.storage.from("qrs").remove([decoded]);
        if (removeError) console.error(removeError);
      } catch (e) {
        console.error("Failed to parse qr path for cleanup", e);
      }
    }

    return data;
  } catch (e) {
    if (shouldFallback(e)) return localDeleteUrl(id);
    throw e;
  }
}
