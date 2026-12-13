/*
 * Big Shot MMA — Double-Click (file://) Protocol Loader
 * Loaded ONLY when index.html is opened directly from disk (location.protocol === "file:").
 * Intercepts Image/Audio src, XMLHttpRequest, and fetch for ./assets/... paths and serves
 * them in-memory from window.__FILE_ASSETS__ (same-origin data: URIs / ArrayBuffers / text)
 * so Chrome & Safari have zero CORS errors and zero tainted-canvas SecurityErrors.
 */
(function () {
  "use strict";

  var assets = window.__FILE_ASSETS__;
  if (!assets) return;

  function normalizeAssetKey(url) {
    if (!url || typeof url !== "string") return null;
    if (url.indexOf("data:") === 0 || url.indexOf("blob:") === 0) return null;
    var clean = url.split("?")[0].split("#")[0];
    var idx = clean.indexOf("assets/");
    if (idx === -1) return null;
    try { clean = decodeURIComponent(clean.slice(idx)); } catch (e) { clean = clean.slice(idx); }
    return assets[clean] ? clean : null;
  }

  function dataUriToUint8Array(dataUri) {
    var comma = dataUri.indexOf(",");
    var b64 = comma >= 0 ? dataUri.slice(comma + 1) : dataUri;
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function dataUriToText(dataUri) {
    var bytes = dataUriToUint8Array(dataUri);
    if (typeof TextDecoder !== "undefined") {
      return new TextDecoder("utf-8").decode(bytes);
    }
    var out = "";
    for (var i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    return out;
  }

  function dataUriMime(dataUri) {
    var m = /^data:([^;]+);/.exec(dataUri);
    return m ? m[1] : "application/octet-stream";
  }

  window.BSMMA_RESOLVE_ASSET = function (url) {
    var key = normalizeAssetKey(url);
    return key ? assets[key] : url;
  };
  window.__OFFLINE_DATA_URIS__ = window.__OFFLINE_DATA_URIS__ || {};
  Object.keys(assets).forEach(function (k) {
    window.__OFFLINE_DATA_URIS__["./" + k] = assets[k];
    window.__OFFLINE_DATA_URIS__[k] = assets[k];
  });

  // 1. Intercept HTMLImageElement.prototype.src so every Image (Lime, fighter-renderer, pixel-font, combat-core)
  //    receives a same-origin data: URI and NEVER taints <canvas> under file://
  try {
    var imgDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
    if (imgDesc && imgDesc.set && imgDesc.get) {
      Object.defineProperty(HTMLImageElement.prototype, "src", {
        configurable: true,
        enumerable: true,
        get: function () { return imgDesc.get.call(this); },
        set: function (val) {
          var key = normalizeAssetKey(String(val || ""));
          imgDesc.set.call(this, key ? assets[key] : val);
        }
      });
    }
  } catch (e) {}

  // 2. Intercept HTMLMediaElement.prototype.src for HTML5 Audio fallback
  try {
    var mediaDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "src");
    if (mediaDesc && mediaDesc.set && mediaDesc.get) {
      Object.defineProperty(HTMLMediaElement.prototype, "src", {
        configurable: true,
        enumerable: true,
        get: function () { return mediaDesc.get.call(this); },
        set: function (val) {
          var key = normalizeAssetKey(String(val || ""));
          mediaDesc.set.call(this, key ? assets[key] : val);
        }
      });
    }
  } catch (e) {}

  // 3. Patch XMLHttpRequest for file:// text, binary, and audio requests (Lime & Howler)
  var OrigXHR = window.XMLHttpRequest;
  if (OrigXHR && OrigXHR.prototype) {
    var origOpen = OrigXHR.prototype.open;
    var origSend = OrigXHR.prototype.send;

    OrigXHR.prototype.open = function (method, url) {
      this.__bsmmaAssetKey = normalizeAssetKey(String(url || ""));
      return origOpen.apply(this, arguments);
    };

    OrigXHR.prototype.send = function () {
      var key = this.__bsmmaAssetKey;
      if (!key) return origSend.apply(this, arguments);

      var self = this;
      var uri = assets[key];
      setTimeout(function () {
        try {
          var rt = self.responseType || "";
          var resp;
          var respText = "";
          if (rt === "arraybuffer") {
            resp = dataUriToUint8Array(uri).buffer;
          } else if (rt === "blob") {
            resp = new Blob([dataUriToUint8Array(uri)], { type: dataUriMime(uri) });
          } else if (rt === "json") {
            respText = dataUriToText(uri);
            resp = JSON.parse(respText);
          } else {
            respText = dataUriToText(uri);
            resp = respText;
          }

          Object.defineProperty(self, "readyState", { configurable: true, get: function () { return 4; } });
          Object.defineProperty(self, "status", { configurable: true, get: function () { return 200; } });
          Object.defineProperty(self, "statusText", { configurable: true, get: function () { return "OK"; } });
          Object.defineProperty(self, "response", { configurable: true, get: function () { return resp; } });
          if (rt === "" || rt === "text") {
            Object.defineProperty(self, "responseText", { configurable: true, get: function () { return respText; } });
          }

          if (typeof self.onreadystatechange === "function") self.onreadystatechange();
          if (typeof self.onload === "function") self.onload({ target: self, loaded: 1, total: 1 });
          try { self.dispatchEvent(new Event("load")); } catch (e) {}
          try { self.dispatchEvent(new Event("loadend")); } catch (e) {}
        } catch (err) {
          if (typeof self.onerror === "function") self.onerror(err);
        }
      }, 0);
    };
  }

  // 4. Patch window.fetch for file:// text/font requests (pixel-font.js)
  var origFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = (typeof input === "string") ? input : (input && input.url ? input.url : "");
    var key = normalizeAssetKey(url);
    if (key) {
      var uri = assets[key];
      var txt = dataUriToText(uri);
      return Promise.resolve({
        ok: true,
        status: 200,
        text: function () { return Promise.resolve(txt); },
        json: function () { return Promise.resolve(JSON.parse(txt)); },
        arrayBuffer: function () { return Promise.resolve(dataUriToUint8Array(uri).buffer); }
      });
    }
    return origFetch.apply(this, arguments);
  };
})();
