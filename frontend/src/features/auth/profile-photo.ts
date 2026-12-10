export function profilePhoto(image?: string | null) {
  if (!image) return undefined;
  if (/^\/[^/\\]/.test(image)) return image;
  try {
    const url = new URL(image);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : undefined;
  } catch {
    return undefined;
  }
}
