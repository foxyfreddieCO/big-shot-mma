/* Local offline PokiSDK shim (zero ads, instant init) + Direct file:// XHR Asset Shim */
window.PokiSDK = {
  init: function () { return Promise.resolve(); },
  setDebug: function () {},
  gameLoadingStart: function () {},
  gameLoadingProgress: function () {},
  gameLoadingFinished: function () {},
  gameplayStart: function () {},
  gameplayStop: function () {},
  happyTime: function () {},
  commercialBreak: function () { return Promise.resolve(); },
  rewardedBreak: function () { return Promise.resolve(true); },
  displayAd: function () {},
  destroyAd: function () {}
};

(function () {
  "use strict";
  if (typeof window === "undefined" || typeof XMLHttpRequest === "undefined") return;
  if (!window.location || window.location.protocol !== "file:") return;

  var NativeXHR = window.XMLHttpRequest;
  var decodedCache = Object.create(null);

  function resolveOfflineKey(rawUrl) {
    var files = window.__OFFLINE_FILES__;
    if (!files || !rawUrl) return null;
    var u = String(rawUrl).split("?")[0].split("#")[0];
    try { u = decodeURIComponent(u); } catch (e) {}
    u = u.replace(/\\/g, "/");
    if (u.indexOf("./") === 0) u = u.slice(2);
    if (files[u]) return u;
    var keys = Object.keys(files);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (u === k || u.slice(-k.length - 1) === "/" + k) return k;
    }
    return null;
  }

  function decodeBase64ToBytes(key) {
    if (decodedCache[key]) return decodedCache[key];
    var b64 = window.__OFFLINE_FILES__[key];
    var bin = window.atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    decodedCache[key] = bytes;
    return bytes;
  }

  function OfflineXHR() {
    this._native = null;
    this._offlineKey = null;
    this._listeners = Object.create(null);
    this.readyState = 0;
    this.status = 0;
    this.statusText = "";
    this.responseType = "";
    this.response = null;
    this.responseText = "";
    this.responseURL = "";
    this.withCredentials = false;
    this.onreadystatechange = null;
    this.onload = null;
    this.onerror = null;
    this.onprogress = null;
    this.onloadend = null;
    this.upload = { addEventListener: function () {}, removeEventListener: function () {} };
  }

  OfflineXHR.prototype._emit = function (type, ev) {
    var handler = this["on" + type];
    if (typeof handler === "function") {
      try { handler.call(this, ev); } catch (e) {}
    }
    var list = this._listeners[type];
    if (list && list.length) {
      for (var i = 0; i < list.length; i++) {
        try { list[i].call(this, ev); } catch (e) {}
      }
    }
  };

  OfflineXHR.prototype.addEventListener = function (type, fn) {
    if (this._native) return this._native.addEventListener.apply(this._native, arguments);
    if (!this._listeners[type]) this._listeners[type] = [];
    this._listeners[type].push(fn);
  };

  OfflineXHR.prototype.removeEventListener = function (type, fn) {
    if (this._native) return this._native.removeEventListener.apply(this._native, arguments);
    var list = this._listeners[type];
    if (!list) return;
    var idx = list.indexOf(fn);
    if (idx !== -1) list.splice(idx, 1);
  };

  OfflineXHR.prototype.open = function (method, url, async) {
    var key = resolveOfflineKey(url);
    if (key) {
      this._offlineKey = key;
      this.responseURL = String(url);
      this.readyState = 1;
      return;
    }
    this._native = new NativeXHR();
    return this._native.open.apply(this._native, arguments);
  };

  OfflineXHR.prototype.overrideMimeType = function () {
    if (this._native && this._native.overrideMimeType) {
      return this._native.overrideMimeType.apply(this._native, arguments);
    }
  };

  OfflineXHR.prototype.setRequestHeader = function () {
    if (this._native) return this._native.setRequestHeader.apply(this._native, arguments);
  };

  OfflineXHR.prototype.getAllResponseHeaders = function () {
    if (this._native) return this._native.getAllResponseHeaders();
    return "";
  };

  OfflineXHR.prototype.getResponseHeader = function (name) {
    if (this._native) return this._native.getResponseHeader(name);
    return null;
  };

  OfflineXHR.prototype.abort = function () {
    if (this._native) return this._native.abort();
  };

  OfflineXHR.prototype.send = function () {
    if (this._native) {
      this._native.responseType = this.responseType;
      this._native.withCredentials = this.withCredentials;
      this._native.onreadystatechange = this.onreadystatechange;
      this._native.onload = this.onload;
      this._native.onerror = this.onerror;
      this._native.onprogress = this.onprogress;
      this._native.onloadend = this.onloadend;
      return this._native.send.apply(this._native, arguments);
    }

    var self = this;
    var key = this._offlineKey;
    setTimeout(function () {
      try {
        var bytes = decodeBase64ToBytes(key);
        var buf = bytes.buffer.slice(0);
        self.status = 200;
        self.statusText = "OK";
        if (self.responseType === "arraybuffer") {
          self.response = buf;
        } else if (self.responseType === "blob" && typeof Blob !== "undefined") {
          self.response = new Blob([bytes]);
        } else {
          var str = "";
          var chunk = 8192;
          for (var i = 0; i < bytes.length; i += chunk) {
            str += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(bytes.length, i + chunk)));
          }
          self.response = str;
          self.responseText = str;
        }
        var progEv = { lengthComputable: true, loaded: bytes.length, total: bytes.length, target: self };
        self._emit("progress", progEv);
        self.readyState = 4;
        self._emit("readystatechange", { target: self });
        self._emit("load", progEv);
        self._emit("loadend", progEv);
      } catch (err) {
        self.status = 404;
        self.readyState = 4;
        self._emit("error", { message: String(err), target: self });
      }
    }, 0);
  };

  OfflineXHR.UNSENT = 0;
  OfflineXHR.OPENED = 1;
  OfflineXHR.HEADERS_RECEIVED = 2;
  OfflineXHR.LOADING = 3;
  OfflineXHR.DONE = 4;

  window.XMLHttpRequest = OfflineXHR;
})();
