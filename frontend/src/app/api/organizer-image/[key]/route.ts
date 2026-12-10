import { AccountApiError, fetchAccountResponse } from "@/lib/api-profile";
import { getSession } from "@/lib/auth-session";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const cacheHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(_request: Request, { params }: RouteContext<"/api/organizer-image/[key]">) {
  const { key } = await params;
  if (!/^[a-f0-9]{32}$/.test(key)) return new Response(null, { status: 404, headers: cacheHeaders });
  if (!(await getSession().catch(() => null))) return new Response(null, { status: 401, headers: cacheHeaders });

  try {
    const image = await fetchAccountResponse(`organizer/images/${key}`, undefined, imageTypes.join(", "));
    const type = image.headers.get("Content-Type") ?? "";
    if (!imageTypes.includes(type)) return new Response(null, { status: 502, headers: cacheHeaders });
    return new Response(image.body, { headers: { ...cacheHeaders, "Content-Type": type } });
  } catch (error) {
    const status = error instanceof AccountApiError ? error.status : 502;
    return new Response(null, { status, headers: cacheHeaders });
  }
}
