# Plan

## Steps

1. [x] Hello world: the structure, a page, the JSON API and MCP.
2. [x] Adding a link, and a list of downloads that is kept in SQLite.
3. [x] Mega: files and folders.
4. [x] Only downloading what is new, see below.
5. [ ] The queue. Done: two at once, going on after a restart, retries, waiting for Mega's limit. Missing:
   pausing, changing how many at once, an order, a speed limit.
6. [x] Choosing files before anything is downloaded, and a UI in the spirit of qBittorrent.
7. [x] Giving links a name, which is their folder, and Click'n'Load.
8. [ ] More sites, and plain HTTP links.

## Only downloading what is new

Adding a folder again downloads only the files that weren't there before.

- A site gives each file an identity that doesn't depend on its name: for Mega, the file's handle in the
  shared folder. Every finished file is kept with its site and identity, for good, also when the
  download is removed from the list or the file is moved away.
- Adding a link lists the folder and compares. Someone chooses the files, and only what isn't known is
  chosen already. The API and MCP can also start everything new without asking.
- Downloading a file again is possible, by choosing it.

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

## Known limits

- A file has another handle in a folder than in a link to only that file, so adding both downloads it twice.
- Mega's proof of work isn't supported: it says so and tries again later.
- Blood's own TLS is unaudited. It is used on purpose. Mega's contents have their own encryption and
  checksum, which are checked as well.
