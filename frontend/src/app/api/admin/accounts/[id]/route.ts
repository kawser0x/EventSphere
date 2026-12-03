import { isAPIError } from "better-auth/api";
import { auth } from "@/lib/auth";
import { getSession } from "@/lib/auth-session";

function error(status: number, message: string) {
  return Response.json({ error: { message } }, { status });
}

export async function PATCH(request: Request, { params }: RouteContext<"/api/admin/accounts/[id]">) {
  const session = await getSession();
  if (!session) return error(401, "Sign in again to continue.");
  if (session.user.role !== "admin") return error(403, "Access is denied.");

  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{1,36}$/.test(id)) return error(404, "Account not found.");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return error(415, "Send a JSON account update.");
  }
  const body = await request.json().catch(() => null);
  const action = body?.action;
  const role = body?.role;
  const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
  if (action !== "setRole" && action !== "ban" && action !== "unban") return error(422, "Choose an account action.");
  if (action === "setRole" && role !== "user" && role !== "organizer") return error(422, "Choose customer or organizer.");
  if (action === "ban" && (!reason || reason.length > 500)) return error(422, "Enter a reason with 1 to 500 characters.");

  const headers = request.headers;
  try {
    const target = await auth.api.getUser({ headers, query: { id } });
    const targetRole = target.role ?? "user";
    if (id === session.user.id || (targetRole !== "user" && targetRole !== "organizer")) {
      return error(403, "Only customer and organizer accounts can be managed here.");
    }
    if (action === "ban") await auth.api.banUser({ headers, body: { userId: id, banReason: reason } });
    else if (action === "unban") await auth.api.unbanUser({ headers, body: { userId: id } });
    else await auth.api.setRole({ headers, body: { userId: id, role } });
    return new Response(null, { status: 204 });
  } catch (failure) {
    if (isAPIError(failure)) {
      if (failure.statusCode === 404) return error(404, "Account not found.");
      if (failure.statusCode === 401 || failure.statusCode === 403) return error(failure.statusCode, "Access is denied.");
    }
    return error(500, "We couldn’t update this account. Try again.");
  }
}
