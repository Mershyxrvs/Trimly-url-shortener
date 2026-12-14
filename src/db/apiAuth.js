import supabase, {supabaseUrl} from "./supabase";

export async function login({email, password}) {
  const {data, error} = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw new Error(error.message);

  return data;
}

export async function signup({name, email, password, profile_pic}) {
  let profilePicUrl = null;

  /* Upload profile pic only if one was provided — the bucket may not
     exist yet on a fresh Supabase project, and auth should still work. */
  if (profile_pic) {
    const safeName = String(name || "user")
      .trim()
      .replace(/[^a-z0-9-_]/gi, "-")
      .slice(0, 30) || "user";
    const ext = profile_pic.name?.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const fileName = `${safeName}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const {error: storageError} = await supabase.storage
      .from("profile_pic")
      .upload(fileName, profile_pic);

    if (!storageError) {
      const {
        data: {publicUrl},
      } = supabase.storage.from("profile_pic").getPublicUrl(fileName);
      profilePicUrl = publicUrl;
    } else {
      console.warn("Profile pic upload failed, continuing without it:", storageError.message);
    }
  }

  const {data, error} = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        name,
        profile_pic: profilePicUrl,
      },
    },
  });

  if (error) throw new Error(error.message);

  return data;
}

export async function getCurrentUser() {
  const {data: session, error} = await supabase.auth.getSession();
  if (!session.session) return null;

  // const {data, error} = await supabase.auth.getUser();

  if (error) throw new Error(error.message);
  return session.session?.user;
}

export async function logout() {
  const {error} = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

/**
 * Quick connectivity check — returns true if Supabase is reachable.
 * Useful for diagnosing "Failed to fetch" errors.
 */
export async function checkSupabaseConnection() {
  try {
    if (!supabaseUrl) return false;
    const res = await fetch(`${supabaseUrl}/rest/v1/`, {
      method: "HEAD",
      signal: AbortSignal.timeout(8000),
    });
    return res.ok || res.status === 401 || res.status === 403;
  } catch {
    return false;
  }
}
