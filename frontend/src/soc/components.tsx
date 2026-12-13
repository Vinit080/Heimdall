import { useSoc } from "./client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { X, Inbox, Copy, Check } from "lucide-react";
export function Load({
  query,
  children,
}: {
  query: any;
  children: (d: any) => ReactNode;
}) {
  if (query.error)
    return (
      <p role="alert">
        {query.error.message}{" "}
        <button onClick={() => query.refetch()}>Retry</button>
      </p>
    );
  return query.data != null ? (
    <>{children(query.data)}</>
  ) : (
    <div className="skeleton" role="status">
      Loading records…
    </div>
  );
}
export function Time({ value }: { value: string }) {
  const { zone } = useSoc();
  return value ? (
    <time dateTime={value} title={value}>
      {new Date(value).toLocaleString("en-GB", {
        timeZone: zone === "UTC" ? "UTC" : undefined,
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })}
    </time>
  ) : (
    <>—</>
  );
}
export function Badge({ value }: { value: string }) {
  return (
    <span className="badge" data-level={value}>
      {value || "—"}
    </span>
  );
}
export function Empty({ text = "No matching records" }: { text?: string }) {
  return (
    <div className="empty">
      <Inbox />
      {text}
    </div>
  );
}
export function Panel({
  title,
  children,
  link,
  to,
}: {
  title: string;
  children: ReactNode;
  link?: string;
  to?: string;
}) {
  return (
    <section className="panel">
      <div className="panelHead">
        <h2>{title}</h2>
        {to && <Link to={to}>{link || "View all"} →</Link>}
      </div>
      {children}
    </section>
  );
}
export function Dialog({
  title,
  children,
  close,
  drawer = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      className={drawer ? "drawer" : ""}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <div className="panelHead">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <div className="pad stack">{children}</div>
      </article>
    </dialog>
  );
}
export function Options({ items }: { items: string[] }) {
  return items.map((v) => <option key={v}>{v}</option>);
}
export function Technical({ value }: { value: string }) {
  const [copied, set] = useState(false);
  return (
    <button
      className="copy"
      title="Copy value"
      onClick={() =>
        navigator.clipboard.writeText(value).then(
          () => set(true),
          () => set(false),
        )
      }
    >
      {value}
      {copied ? <Check /> : <Copy />}
    </button>
  );
}
export function Pivot({ field, value }: { field: string; value: string }) {
  return value ? (
    <Link
      className="mono"
      to={"/events?" + new URLSearchParams({ [field]: value })}
    >
      {value}
    </Link>
  ) : (
    <>—</>
  );
}
