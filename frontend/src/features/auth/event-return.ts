export function bookingReturnPath(value: unknown) {
  return typeof value === "string" && /^\/events\/[a-z0-9-]{1,140}#booking$/.test(value) ? value : undefined;
}
