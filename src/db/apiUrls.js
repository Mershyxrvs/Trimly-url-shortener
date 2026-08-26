import supabase, {supabaseUrl} from "./supabase";

/* Codes that would shadow app routes or are otherwise off-limits */
const RESERVED_CODES = new Set([
  "auth",
  "dashboard",
  "link",
  "api",
  "admin",
  "login",
  "signup",
  "404",
]);

/* Unambiguous alphabet — no 0/O/1/l so codes survive hand-typing */
const CODE_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
const SHORT_CODE_LENGTH = 7;

export async function getUrls(user_id) {
  let {data, error} = await supabase
    .from("urls")
    .select("*")
    .eq("user_id", user_id);

  if (error) {
    console.error(error);
    if (error.code === "42P01") {
      throw new Error(
        "Database tables not set up yet. Run schema.sql in your Supabase Dashboard → SQL Editor."
      );
    }
    throw new Error("Unable to load URLs");
  }

  return data;
}

export async function getUrl({id, user_id}) {
  const {data, error} = await supabase
    .from("urls")
    .select("*")
    .eq("id", id)
    .eq("user_id", user_id)
    .single();

  if (error) {
    console.error(error);
    throw new Error("Short Url not found");
  }

  return data;
}

export async function getLongUrl(id) {
  /* Lowercase + double-quote the value so odd characters can't bend the
     PostgREST `or` filter. maybeSingle: null (no error) when missing. */
  const code = String(id || "").toLowerCase();
  const {data, error} = await supabase
    .from("urls")
    .select("id, original_url")
    .or(`short_url.eq."${code}",custom_url.eq."${code}"`)
    .maybeSingle();

  if (error) {
    console.error("Error fetching short link:", error);
    return null;
  }

  return data ?? null;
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
  const {data, error} = await supabase
    .from("urls")
    .select("id")
    .or(`short_url.eq."${code}",custom_url.eq."${code}"`)
    .maybeSingle();

  if (error) throw new Error("Unable to verify link availability");
  return Boolean(data);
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
  const custom = await assertCustomUrlAvailable(customUrl);
  const short_url = await generateUniqueShortCode();
  const fileName = `qr-${short_url}`;

  /* Insert first, upload second: a failed upload rolls the row back,
     so we never end up with a live link whose QR is missing — and a
     failed insert never leaves an orphaned file in storage. */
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
    console.error(error);
    if (error.code === "23505") {
      throw new Error("That custom link is already taken");
    }
    throw new Error("Error creating short URL");
  }

  const {error: storageError} = await supabase.storage
    .from("qrs")
    .upload(fileName, qrcode);

  if (storageError) {
    console.error(storageError);
    await supabase.from("urls").delete().eq("id", data.id);
    throw new Error(storageError.message);
  }

  const qr = `${supabaseUrl}/storage/v1/object/public/qrs/${fileName}`;
  const {data: updated, error: updateError} = await supabase
    .from("urls")
    .update({qr})
    .eq("id", data.id)
    .select();

  if (updateError) {
    console.error(updateError);
    /* Never ship a half-created link: roll back file and row, let the
       user retry cleanly. */
    await supabase.storage.from("qrs").remove([fileName]);
    await supabase.from("urls").delete().eq("id", data.id);
    throw new Error("Error creating short URL");
  }

  return updated ?? [{...data, qr}];
}

export async function deleteUrl(id) {
  const {data: row} = await supabase
    .from("urls")
    .select("qr")
    .eq("id", id)
    .maybeSingle();

  const {data, error} = await supabase.from("urls").delete().eq("id", id);

  if (error) {
    console.error(error);
    throw new Error("Unable to delete Url");
  }

  /* Best-effort storage cleanup — don't fail the UX over it */
  if (row?.qr) {
    const fileName = row.qr.split("/").pop();
    const {error: removeError} = await supabase.storage
      .from("qrs")
      .remove([fileName]);
    if (removeError) console.error(removeError);
  }

  return data;
}
