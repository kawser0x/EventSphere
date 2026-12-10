export function isBlogReturnPath(value: unknown): value is string {
  return typeof value === "string" && /^\/blogs(?:\/new|\/[1-9][0-9]{0,19}#comments)?$/.test(value);
}

export function accountReturnPath(value: unknown, role = "user") {
  if (isBlogReturnPath(value)) return value;
  if (value === "/recommendations" && (role === "user" || role === "organizer")) return value;

  return role === "user" && typeof value === "string" && /^\/events\/[a-z0-9-]{1,140}#(?:booking|save-event)$/.test(value)
    ? value : undefined;
}
