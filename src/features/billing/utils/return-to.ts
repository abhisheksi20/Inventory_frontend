export function safeReturnTo(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return null;
  }
  return value;
}

export function returnToWithCustomer(returnTo: string, customerId: string): string {
  const url = new URL(returnTo, "http://localhost");
  url.searchParams.set("customerId", customerId);
  return `${url.pathname}${url.search}`;
}