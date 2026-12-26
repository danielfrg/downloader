# Plan

## Steps

1. [x] Hello world: the structure, a page, the JSON API and MCP.
2. [ ] Adding a link, and a list of downloads that is kept in SQLite.
3. [ ] Mega: files and folders.
4. [ ] Only downloading what is new, see below.
5. [ ] A queue: how many at once, pausing, going on after a restart, retries.
6. [ ] More sites, and plain HTTP links.

## Only downloading what is new

Adding a folder again downloads only the files that weren't there before.

- A site gives each file an identity that doesn't depend on its name: for Mega, the file's handle in the
  shared folder. Every finished file is kept with its site and identity, for good, also when the
  download is removed from the list or the file is moved away.
- Adding a link lists the folder, compares, and queues only what isn't known. The answer says how many
  files are new and how many were skipped, in the UI, the API and MCP.
- Downloading a file again is possible, by asking for it.

How the others do it:

- pyLoad compares the file's name in the package's folder, and only skips when "Skip already existing
  files" is on. It is off by default, and then the file is downloaded again as `name (1)`. With it on, a
  file that was moved or renamed is still downloaded again.
- JDownloader gives links an identity (`getLinkID`, for Mega the file's handle) and compares it with the
  links it has in its lists.

## Sites

Like in both of them, a site has two parts: one that turns a link into files (a folder has many), and one
that downloads a file.

What Mega needs, from how pyLoad does it (`MegaCoNz.py`, `MegaCoNzFolder.py`):

- `POST https://g.api.mega.co.nz/cs`, with `a: "f"` to list a folder and `a: "g"` for a file's address
- The key is in the link, after the `#`. Names and files are encrypted with AES: ECB for the keys in a
  folder, CBC for names and the checksum, CTR for the contents.
- Folders in folders, a limit on how much can be downloaded for free, and sometimes a proof of work

## Open questions

- Blood's own TLS is unaudited, and Blood says not to use it in production. Use it for downloads, or run
  `curl`?
