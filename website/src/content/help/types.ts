import type { L } from "@/lib/cn";
/** Shared by the help centre and the legal pages. */
export type Block =
  | { type: "p" | "h" | "note"; text: L }
  | { type: "steps" | "list"; items: L<string[]> };
