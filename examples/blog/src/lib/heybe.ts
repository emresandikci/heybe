import { createClient } from "@heybejs/client";

export const heybe = createClient(
  import.meta.env.VITE_HEYBE_URL ?? "http://127.0.0.1:8090",
);
