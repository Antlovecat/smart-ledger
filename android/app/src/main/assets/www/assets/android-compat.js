/* 兼容较老 Android WebView（Chrome 80+）缺失的少量 API */
(function () {
  if (!Object.hasOwn) {
    Object.hasOwn = function (obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); };
  }
  if (!Array.prototype.at) {
    Array.prototype.at = function (n) {
      var len = this.length >>> 0;
      var k = Math.trunc(n) || 0;
      if (k < 0) k += len;
      return (k < 0 || k >= len) ? undefined : this[k];
    };
    if (typeof String !== 'undefined' && !String.prototype.at) {
      String.prototype.at = function (n) {
        var s = String(this);
        var k = Math.trunc(n) || 0;
        if (k < 0) k += s.length;
        return (k < 0 || k >= s.length) ? undefined : s.charAt(k);
      };
    }
  }
  if (!String.prototype.replaceAll) {
    String.prototype.replaceAll = function (search, replacement) {
      if (search instanceof RegExp) {
        if (!search.global) throw new TypeError('replaceAll must be called with a global RegExp');
        return this.replace(search, replacement);
      }
      return this.split(String(search)).join(String(replacement));
    };
  }
  if (!Array.prototype.findLast) {
    Array.prototype.findLast = function (fn, thisArg) {
      for (var i = this.length - 1; i >= 0; i--) if (fn.call(thisArg, this[i], i, this)) return this[i];
      return undefined;
    };
    Array.prototype.findLastIndex = function (fn, thisArg) {
      for (var i = this.length - 1; i >= 0; i--) if (fn.call(thisArg, this[i], i, this)) return i;
      return -1;
    };
  }
  if (!Element.prototype.replaceChildren) {
    Element.prototype.replaceChildren = function () {
      while (this.firstChild) this.removeChild(this.firstChild);
      for (var i = 0; i < arguments.length; i++) {
        var node = arguments[i];
        this.appendChild(node instanceof Node ? node : document.createTextNode(String(node)));
      }
    };
  }
  if (!window.structuredClone) {
    window.structuredClone = function (v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); };
  }
  if (!Array.prototype.flat) {
    Array.prototype.flat = function (depth) {
      var d = depth === undefined ? 1 : Number(depth);
      var out = [];
      (function walk(arr, level) {
        for (var i = 0; i < arr.length; i++) {
          if (Array.isArray(arr[i]) && level > 0) walk(arr[i], level - 1);
          else out.push(arr[i]);
        }
      })(this, d);
      return out;
    };
  }
})();
