import {
  createContext,
  useContext,
  useRef,
  useState,
  createElement,
} from "react";
import { useQuery, QueryClient } from "@tanstack/react-query";
export type RecordData = Record<string, any>;
export const cache = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 12000, refetchInterval: 45000 },
  },
});
export const Context = createContext<RecordData>({});
export const useSoc = () => useContext(Context);
export const severities = ["Critical", "High", "Medium", "Low", "Info"];
export const stages = [
  "New",
  "Triaged",
  "Investigating",
  "Containment",
  "Remediation",
  "Recovery",
  "Closed",
];
export const roles = [
  "Admin",
  "SOC Manager",
  "Tier 2 Analyst",
  "Tier 1 Analyst",
  "Auditor",
  "Demo Viewer",
];
export function url(path: string) {
  return "/api/v1" + path;
}
export function token() {
  return sessionStorage.getItem("access");
}
export function signout() {
  sessionStorage.removeItem("access");
  sessionStorage.removeItem("cursor");
  cache.clear();
  location.replace("/login");
}
export async function api(
  path: string,
  method = "GET",
  data?: unknown,
  auth = token(),
  file = false,
) {
  const headers = new Headers();
  if (auth) headers.set("Authorization", "Bearer " + auth);
  if (data && !(data instanceof FormData))
    headers.set("Content-Type", "application/json");
  const r = await fetch(url(path), {
    method,
    headers,
    body: data instanceof FormData ? data : JSON.stringify(data),
  });
  if (!r.ok) {
    if (
      r.status === 401 &&
      token() &&
      auth === token() &&
      !path.includes("/login")
    )
      signout();
    const error = await r.json().catch(() => ({}));
    throw new Error(error.error || "Service unavailable (" + r.status + ")");
  }
  if (file) {
    const object = URL.createObjectURL(await r.blob());
    const a = document.createElement("a");
    a.href = object;
    a.download =
      r.headers
        .get("Content-Disposition")
        ?.split("filename=")[1]
        ?.replaceAll('"', "") || "heimdall.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(object), 1000);
    return;
  }
  return r.json();
}
export function useData(path: string) {
  return useQuery({
    queryKey: [path],
    queryFn: () => api(path),
    enabled: !!path,
  });
}
export function useAction() {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const pending = useRef(false);
  async function run(
    path: string,
    data?: unknown,
    method = "POST",
    after?: (v: any) => void,
  ) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const v = await api(
        path,
        method === "download" ? "GET" : method,
        data,
        token(),
        method === "download",
      );
      if (method !== "download") await cache.invalidateQueries();
      after?.(v);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return {
    run,
    busy,
    feedback: error
      ? createElement("p", { role: "alert" }, error)
      : busy
        ? createElement("small", { role: "status" }, "Working…")
        : null,
  };
}
export function values(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form)) as Record<string, string>;
}
