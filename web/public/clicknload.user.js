// ==UserScript==
// @name         bdownloader Click'n'Load
// @namespace    bdownloader
// @version      1.0
// @description  Sends Click'n'Load buttons to bdownloader, which asks before it downloads anything.
// @match        *://*/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

// Click'n'Load buttons send their links to a download manager on this computer, at port 9666. This sends
// them to bdownloader instead, in a new tab. Nothing else on a page is read or changed.
(() => {
  "use strict";

  const APP = "https://bdownloader.example.com";
  const FIELDS = ["urls", "crypted", "jk", "package"];

  /** Which kind of Click'n'Load an address is, if it is one. */
  function kindOf(address) {
    try {
      const url = new URL(address, location.href);
      const isLocal = ["127.0.0.1", "localhost"].includes(url.hostname) && url.port === "9666";
      return isLocal ? (/^\/flash\/(add|addcrypted2)\/?$/.exec(url.pathname)?.[1] ?? null) : null;
    } catch {
      return null;
    }
  }

  function send(data) {
    const fields = new URLSearchParams();
    for (const name of FIELDS) {
      const value = data.get(name);
      if (typeof value === "string" && value) fields.set(name, value);
    }
    // After the #, so the links don't end up in the logs of a server.
    const address = `${APP}/#clicknload?${fields}`;
    if (!window.open(address, "_blank")) location.href = address;
  }

  // Pages look at this to know whether there is a download manager.
  window.jdownloader = true;

  addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !kindOf(form.getAttribute("action") ?? "")) return;
    // This runs last, so the page could already fill in the form, or stop it.
    if (event.defaultPrevented) return;
    event.preventDefault();
    send(new FormData(form));
  });

  const submit = HTMLFormElement.prototype.submit;
  HTMLFormElement.prototype.submit = function () {
    if (kindOf(this.getAttribute("action") ?? "")) send(new FormData(this));
    else submit.call(this);
  };

  const originalFetch = window.fetch;
  window.fetch = function (input, init) {
    const isPost = init?.method?.toUpperCase() === "POST";
    if (isPost && kindOf(input instanceof Request ? input.url : String(input))) {
      const body = typeof init.body === "string" ? new URLSearchParams(init.body) : init.body;
      if (body instanceof FormData || body instanceof URLSearchParams) {
        send(body);
        return Promise.resolve(new Response("success\r\n"));
      }
    }
    return originalFetch.apply(this, arguments);
  };
})();
