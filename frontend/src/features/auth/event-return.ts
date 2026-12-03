export function accountReturnPath(value: unknown) {
  return typeof value === "string" && (value === "/recommendations" || /^\/events\/[a-z0-9-]{1,140}#(?:booking|save-event)$/.test(value))
    ? value : undefined;
}
