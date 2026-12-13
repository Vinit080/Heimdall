import { Link } from "react-router-dom";
export default function Brand({
  consoleMode = false,
}: {
  consoleMode?: boolean;
}) {
  return (
    <Link
      to="/"
      className="brand"
      aria-label={consoleMode ? "HEIMDALL SOC CONSOLE home" : "HEIMDALL home"}
    >
      <img width="30" height="30" src="/favicon.svg" alt="" />
      <b>HEIMDALL {consoleMode && <small>SOC CONSOLE</small>}</b>
    </Link>
  );
}
