// annele.com/restricted/ — asks for a project's password, then shows its pages.
// The pages are not on this website. They are fetched from a service that checks the
// password; this file holds no password and no document.
(function () {
  "use strict";
  var script = document.currentScript;
  var API = (script && script.dataset.api) || "https://mhhxnlohzqkfsmavdlsr.supabase.co/functions/v1/restricted-pages";
  var parts = location.pathname.split("/").filter(Boolean);
  var at = parts.indexOf("restricted");
  var project = at >= 0 && parts[at + 1] && parts[at + 1].indexOf(".") < 0 ? parts[at + 1] : "";
  var base = "/" + parts.slice(0, at + 2).join("/") + "/";
  var file = new URLSearchParams(location.search).get("f") || "index.html";
  var KEY = "restricted:" + project;

  function call(body) {
    return fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j }; }); });
  }

  function bytes(b64) {
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Added to each page shown, so a link to another file of the same project opens through the password check.
  var LINKS = "<script>document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;" +
    "var h=a.getAttribute('href');if(!h||/^(#|[a-z][a-z0-9+.-]*:|\\/\\/|\\/)/i.test(h))return;e.preventDefault();" +
    "location.href=" + JSON.stringify(base) + "+'?f='+encodeURIComponent(h.split('#')[0])+(h.indexOf('#')>=0?h.slice(h.indexOf('#')):'');});<\/script>";

  function show(doc) {
    var data = bytes(doc.b64);
    if (/^text\/html/.test(doc.type)) {
      var html = new TextDecoder("utf-8").decode(data);
      html = /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, LINKS + "</body>") : html + LINKS;
      document.open(); document.write(html); document.close();
    } else {
      location.replace(URL.createObjectURL(new Blob([data], { type: doc.type })));
    }
  }

  function form(message) {
    document.title = "Annele.com";
    document.body.innerHTML =
      '<main class="card"><h1>Annele.com</h1><p>This page is private. Enter the password you were given.</p>' +
      '<form id="f"><label for="p">Password</label><input id="p" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" required autofocus>' +
      '<button id="b" type="submit">Open</button><div id="m" role="status" aria-live="polite"></div></form></main>';
    var input = document.getElementById("p"), button = document.getElementById("b"), status = document.getElementById("m");
    status.textContent = message || "";
    document.getElementById("f").addEventListener("submit", function (event) {
      event.preventDefault(); button.disabled = true; status.textContent = "Opening…";
      call({ action: "open", project: project, password: input.value, file: file }).then(function (r) {
        if (r.body.token) sessionStorage.setItem(KEY, r.body.token);
        if (r.status === 200) return show(r.body);
        status.textContent = r.status === 404 ? "That page is not here." : "That password is not right. Please try again.";
        button.disabled = false; input.select(); input.focus();
      }).catch(function () {
        status.textContent = "Could not reach the service. Please try again in a moment."; button.disabled = false;
      });
    });
  }

  if (!project) { document.body.innerHTML = '<main class="card"><h1>Annele.com</h1><p>Please open the full link you were sent.</p></main>'; return; }
  var token = sessionStorage.getItem(KEY);
  if (!token) return form();
  call({ action: "get", project: project, token: token, file: file }).then(function (r) {
    if (r.status === 200) return show(r.body);
    if (r.status === 404) return form("That page is not here.");
    sessionStorage.removeItem(KEY); form();
  }).catch(function () { form("Could not reach the service. Please try again in a moment."); });
})();
