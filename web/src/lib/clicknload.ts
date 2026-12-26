// Click'n'Load: a button on a page that gives its links to a download manager. The script in
// `web/public/` sends them here, after the # of the address.

export type HandedOver = { links: string[]; name: string };

const START = "#clicknload?";

// Read right away, before Inertia looks at the address, and taken out of it so a reload doesn't ask again.
let fields: URLSearchParams | null = null;
if (location.hash.startsWith(START)) {
  fields = new URLSearchParams(location.hash.slice(START.length));
  history.replaceState(history.state, "", location.pathname + location.search);
}

/** What a button sent, once, or null. Fails when it can't be read. */
export function handedOver(): Promise<HandedOver> | null {
  if (!fields) return null;
  const sent = fields;
  fields = null;
  return read(sent);
}

async function read(sent: URLSearchParams): Promise<HandedOver> {
  const crypted = sent.get("crypted");
  const text = crypted ? await decrypt(crypted, sent.get("jk") ?? "") : (sent.get("urls") ?? "");
  // What it is filled up with at the end isn't part of a link either.
  const links = text.split(/[\s\u0000-\u001f]+/).filter(Boolean);
  if (links.length === 0) throw new Error("Click'n'Load sent no links");
  return { links, name: sent.get("package") ?? "" };
}

/** AES-CBC, where the key is also what it starts with. */
async function decrypt(crypted: string, jk: string): Promise<string> {
  // `jk` is a function that returns the key. It comes from another site, so it is read and never run.
  const hex = /return\s*\(?\s*["']([0-9a-f]{32})["']/i.exec(jk)?.[1];
  if (!hex) throw new Error("Click'n'Load sent a key that can't be read");
  // Browsers have no AES on pages without HTTPS, except on this computer.
  if (!crypto.subtle) throw new Error("Click'n'Load needs bdownloader to be opened with HTTPS");
  try {
    const bytes = Uint8Array.from(hex.match(/../g)!, (pair) => parseInt(pair, 16));
    const data = Uint8Array.from(atob(crypted.replace(/ /g, "+")), (c) => c.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw", bytes, "AES-CBC", false, ["encrypt", "decrypt"]);
    // Browsers insist on an ending that Click'n'Load often doesn't have, so another block with one is added.
    const last = data.slice(-16);
    const ending = await crypto.subtle.encrypt({ name: "AES-CBC", iv: last }, key, new Uint8Array(0));
    const whole = new Uint8Array(data.length + 16);
    whole.set(data);
    whole.set(new Uint8Array(ending), data.length);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-CBC", iv: bytes }, key, whole));
  } catch {
    throw new Error("Click'n'Load sent links that can't be read");
  }
}
