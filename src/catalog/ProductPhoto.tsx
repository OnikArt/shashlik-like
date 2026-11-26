import type { ImgHTMLAttributes } from "react";

// Media uploads receive a fresh UUID. A new photo therefore uses its original
// immediately, even when the frontend has not shipped a matching thumbnail.
const mediaPhotos = import.meta.glob<string>("./photos/*.jpg", {
  eager: true,
  query: "?url",
  import: "default",
});
const originalWidths: Record<string, number> = {
  "/assets/chicken-skewer-reference-v1.jpg": 1672,
  "/assets/shashlik-hero-optimized.jpg": 1600,
  "/assets/shawarma-optimized.jpg": 1200,
};

function photoCandidates(src: string) {
  const id = src.match(/^\/api\/media\/([a-f0-9-]{36})$/)?.[1];
  if (id) {
    const small = mediaPhotos[`./photos/${id}-480.jpg`];
    const large = mediaPhotos[`./photos/${id}-960.jpg`];
    if (small && large) return `${small} 480w, ${large} 960w`;
  }
  const width = originalWidths[src];
  if (width) {
    const small = src.replace("/assets/", "/assets/catalog/").replace(".jpg", "-480.jpg");
    return `${small} 480w, ${src} ${width}w`;
  }
}

export function ProductPhoto({ src, sizes, ...props }: ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  const candidates = photoCandidates(src);
  return <img {...props} src={src} srcSet={candidates} sizes={candidates ? sizes : undefined}
    onError={event => {
      if (event.currentTarget.hasAttribute("srcset")) event.currentTarget.removeAttribute("srcset");
    }}/>;
}
