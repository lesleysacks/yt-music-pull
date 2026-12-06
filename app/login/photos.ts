import type { AuthMode } from "@/lib/authForm";

// Unsplash photos, hotlinked from images.unsplash.com as the Unsplash API
// guidelines require, with the photographer credited on the page.
export type AuthPhoto = {
  id: string;
  base: string;
  alt: string;
  photographer: string;
  profile: string;
  page: string;
};

const UTM = "utm_source=yt_music_pull&utm_medium=referral";

export const AUTH_PHOTOS: Record<AuthMode, AuthPhoto> = {
  login: {
    id: "DQq3MIMR7oU",
    base: "https://images.unsplash.com/photo-1557787824-93666b9f6093",
    alt: "DJ at a mixer under red light",
    photographer: "Fábio Alves",
    profile: `https://unsplash.com/@barncreative?${UTM}`,
    page: `https://unsplash.com/photos/DQq3MIMR7oU?${UTM}`,
  },
  signup: {
    id: "_WaZBtx-eUI",
    base: "https://images.unsplash.com/photo-1572327918400-f1932eded229",
    alt: "DJ's hands on the mixer sliders at a live gig",
    photographer: "Maximalfocus",
    profile: `https://unsplash.com/@maximalfocus?${UTM}`,
    page: `https://unsplash.com/photos/_WaZBtx-eUI?${UTM}`,
  },
};

export const UNSPLASH_HOME = `https://unsplash.com/?${UTM}`;

/** Resized, compressed (WebP/AVIF where supported) URL from Unsplash's image CDN. */
export function photoUrl(photo: AuthPhoto, width: number): string {
  return `${photo.base}?auto=format&fit=crop&w=${width}&q=70`;
}

export function photoSrcSet(photo: AuthPhoto): string {
  return [640, 960, 1280, 1600].map((w) => `${photoUrl(photo, w)} ${w}w`).join(", ");
}
