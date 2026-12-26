import { count } from "./format";
import type { File, Package } from "./types";

export type Status = "opening" | "listing" | "choosing" | "downloading" | "queued" | "finished" | "failed";
export type Tone = "neutral" | "success" | "warning" | "danger" | "info";

/** The filters on the left, in this order. */
export const STATUSES: { status: Status; label: string; tone: Tone }[] = [
  { status: "downloading", label: "Downloading", tone: "info" },
  { status: "queued", label: "Waiting", tone: "neutral" },
  { status: "choosing", label: "Choose files", tone: "warning" },
  { status: "opening", label: "Needs your browser", tone: "warning" },
  { status: "listing", label: "Looking", tone: "neutral" },
  { status: "finished", label: "Finished", tone: "success" },
  { status: "failed", label: "Failed", tone: "danger" },
];

const FILE_STATUSES: Record<File["status"], { label: string; tone: Tone }> = {
  offered: { label: "Not chosen yet", tone: "warning" },
  skipped: { label: "Not chosen", tone: "neutral" },
  queued: { label: "Waiting", tone: "neutral" },
  downloading: { label: "Downloading", tone: "info" },
  finished: { label: "Finished", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
};

export const describe = (status: Status) => STATUSES.find((s) => s.status === status)!;
export const describeFile = (file: File) => FILE_STATUSES[file.status];

/** What isn't in the files of a container, like ", 1 link is gone", or empty. */
export function leftOut(pkg: Package): string {
  const skipped = pkg.skipped > 0 ? `, ${count(pkg.skipped, "link")} to other sites skipped` : "";
  const gone = pkg.gone > 0 ? `, ${count(pkg.gone, "link")} ${pkg.gone === 1 ? "is" : "are"} gone` : "";
  return skipped + gone;
}

/** A package with what its row shows. Files that nobody chose don't count. */
export type Row = {
  pkg: Package;
  name: string;
  status: Status;
  chosen: number;
  finished: number;
  size: number;
  done: number;
  speed: number;
};

export function toRow(pkg: Package): Row {
  const files = pkg.files.filter((f) => f.status !== "offered" && f.status !== "skipped");
  const sum = (of: (file: File) => number) => files.reduce((total, f) => total + of(f), 0);
  return {
    pkg,
    // Without the key, which is after the #.
    name: pkg.folder || pkg.name || pkg.link.replace(/#.*/, ""),
    status: statusOf(pkg, files),
    chosen: files.length,
    finished: files.filter((f) => f.status === "finished").length,
    size: sum((f) => f.size),
    done: sum((f) => f.done),
    speed: sum((f) => f.speed),
  };
}

function statusOf(pkg: Package, files: File[]): Status {
  // What needs someone comes first.
  if (pkg.state !== "ready") return pkg.state;
  for (const status of ["downloading", "queued", "failed"] as const) {
    if (files.some((f) => f.status === status)) return status;
  }
  return "finished";
}
