import { useSyncExternalStore } from "react";
import { heybe } from "./heybe";

export const useAuthRecord = () =>
  useSyncExternalStore(
    (notify) => heybe.authStore.onChange(notify),
    () => heybe.authStore.record,
  );
