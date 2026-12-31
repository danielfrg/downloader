// Mirrors the Blood structs that pages are given.

/** `server/services/status.blood` */
export type AppStatus = {
  name: string;
  version: string;
  started: number;
  dir: string;
  database: string;
  gdrive_configured: boolean;
};

/** `server/internal/downloads/downloads.blood` */
export type Package = {
  id: number;
  link: string;
  /** Empty until the site said what is behind the link. */
  name: string;
  /** The folder someone chose, which is also what it is called then, or empty. */
  folder: string;
  /** `opening` is a container that waits for the links on its page. */
  state: "opening" | "listing" | "choosing" | "ready" | "failed";
  error: string;
  /** Links in a container to sites that aren't supported, and ones with nothing behind them any more. */
  skipped: number;
  gone: number;
  files: File[];
};

export type File = {
  id: number;
  name: string;
  folder: string;
  size: number;
  status: "offered" | "skipped" | "queued" | "downloading" | "finished" | "failed";
  /** Downloaded before, or being downloaded with another link. */
  known: boolean;
  error: string;
  /** Milliseconds since 1970. */
  retryAt: number;
  done: number;
  /** Bytes in a second. */
  speed: number;
};
