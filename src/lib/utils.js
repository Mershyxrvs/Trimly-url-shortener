import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

// Short URL base — override with VITE_SHORT_DOMAIN if you own trimly.in
// Otherwise uses the site's actual origin so links work on localhost/Vercel.
export function getShortBase() {
  const envDomain = import.meta.env.VITE_SHORT_DOMAIN;
  if (envDomain) return envDomain.replace(/\/$/, "");
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "https://trimly.in";
}

export function getShortUrl(slug) {
  if (!slug) return getShortBase();
  return `${getShortBase()}/${slug}`;
}

export function getShortHostLabel() {
  return getShortBase().replace(/^https?:\/\//, "");
}
