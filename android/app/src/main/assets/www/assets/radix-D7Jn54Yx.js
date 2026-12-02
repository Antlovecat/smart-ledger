var __typeError = (msg) => {
  throw TypeError(msg);
};
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var _e2, _a2;
import { r as e, t } from "./rolldown-runtime-hePW80VL.js";
var n = t((e2) => {
  var t2 = Symbol.for(`react.transitional.element`), n2 = Symbol.for(`react.portal`), r2 = Symbol.for(`react.fragment`), i2 = Symbol.for(`react.strict_mode`), a2 = Symbol.for(`react.profiler`), o2 = Symbol.for(`react.consumer`), s2 = Symbol.for(`react.context`), c2 = Symbol.for(`react.forward_ref`), l2 = Symbol.for(`react.suspense`), u2 = Symbol.for(`react.memo`), d2 = Symbol.for(`react.lazy`), f2 = Symbol.for(`react.activity`), p2 = Symbol.iterator;
  function m2(e3) {
    return typeof e3 != `object` || !e3 ? null : (e3 = p2 && e3[p2] || e3[`@@iterator`], typeof e3 == `function` ? e3 : null);
  }
  var h2 = { isMounted: function() {
    return false;
  }, enqueueForceUpdate: function() {
  }, enqueueReplaceState: function() {
  }, enqueueSetState: function() {
  } }, g2 = Object.assign, _2 = {};
  function v2(e3, t3, n3) {
    this.props = e3, this.context = t3, this.refs = _2, this.updater = n3 || h2;
  }
  v2.prototype.isReactComponent = {}, v2.prototype.setState = function(e3, t3) {
    if (typeof e3 != `object` && typeof e3 != `function` && e3 != null) throw Error(`takes an object of state variables to update or a function which returns an object of state variables.`);
    this.updater.enqueueSetState(this, e3, t3, `setState`);
  }, v2.prototype.forceUpdate = function(e3) {
    this.updater.enqueueForceUpdate(this, e3, `forceUpdate`);
  };
  function y2() {
  }
  y2.prototype = v2.prototype;
  function b2(e3, t3, n3) {
    this.props = e3, this.context = t3, this.refs = _2, this.updater = n3 || h2;
  }
  var x2 = b2.prototype = new y2();
  x2.constructor = b2, g2(x2, v2.prototype), x2.isPureReactComponent = true;
  var S2 = Array.isArray;
  function C2() {
  }
  var w2 = { H: null, A: null, T: null, S: null }, T2 = Object.prototype.hasOwnProperty;
  function E2(e3, n3, r3) {
    var i3 = r3.ref;
    return { $$typeof: t2, type: e3, key: n3, ref: i3 === void 0 ? null : i3, props: r3 };
  }
  function D2(e3, t3) {
    return E2(e3.type, t3, e3.props);
  }
  function O2(e3) {
    return typeof e3 == `object` && !!e3 && e3.$$typeof === t2;
  }
  function k2(e3) {
    var t3 = { "=": `=0`, ":": `=2` };
    return `$` + e3.replace(/[=:]/g, function(e4) {
      return t3[e4];
    });
  }
  var A2 = /\/+/g;
  function j2(e3, t3) {
    return typeof e3 == `object` && e3 && e3.key != null ? k2(`` + e3.key) : t3.toString(36);
  }
  function M2(e3) {
    switch (e3.status) {
      case `fulfilled`:
        return e3.value;
      case `rejected`:
        throw e3.reason;
      default:
        switch (typeof e3.status == `string` ? e3.then(C2, C2) : (e3.status = `pending`, e3.then(function(t3) {
          e3.status === `pending` && (e3.status = `fulfilled`, e3.value = t3);
        }, function(t3) {
          e3.status === `pending` && (e3.status = `rejected`, e3.reason = t3);
        })), e3.status) {
          case `fulfilled`:
            return e3.value;
          case `rejected`:
            throw e3.reason;
        }
    }
    throw e3;
  }
  function N2(e3, r3, i3, a3, o3) {
    var s3 = typeof e3;
    (s3 === `undefined` || s3 === `boolean`) && (e3 = null);
    var c3 = false;
    if (e3 === null) c3 = true;
    else switch (s3) {
      case `bigint`:
      case `string`:
      case `number`:
        c3 = true;
        break;
      case `object`:
        switch (e3.$$typeof) {
          case t2:
          case n2:
            c3 = true;
            break;
          case d2:
            return c3 = e3._init, N2(c3(e3._payload), r3, i3, a3, o3);
        }
    }
    if (c3) return o3 = o3(e3), c3 = a3 === `` ? `.` + j2(e3, 0) : a3, S2(o3) ? (i3 = ``, c3 != null && (i3 = c3.replace(A2, `$&/`) + `/`), N2(o3, r3, i3, ``, function(e4) {
      return e4;
    })) : o3 != null && (O2(o3) && (o3 = D2(o3, i3 + (o3.key == null || e3 && e3.key === o3.key ? `` : (`` + o3.key).replace(A2, `$&/`) + `/`) + c3)), r3.push(o3)), 1;
    c3 = 0;
    var l3 = a3 === `` ? `.` : a3 + `:`;
    if (S2(e3)) for (var u3 = 0; u3 < e3.length; u3++) a3 = e3[u3], s3 = l3 + j2(a3, u3), c3 += N2(a3, r3, i3, s3, o3);
    else if (u3 = m2(e3), typeof u3 == `function`) for (e3 = u3.call(e3), u3 = 0; !(a3 = e3.next()).done; ) a3 = a3.value, s3 = l3 + j2(a3, u3++), c3 += N2(a3, r3, i3, s3, o3);
    else if (s3 === `object`) {
      if (typeof e3.then == `function`) return N2(M2(e3), r3, i3, a3, o3);
      throw r3 = String(e3), Error(`Objects are not valid as a React child (found: ` + (r3 === `[object Object]` ? `object with keys {` + Object.keys(e3).join(`, `) + `}` : r3) + `). If you meant to render a collection of children, use an array instead.`);
    }
    return c3;
  }
  function P2(e3, t3, n3) {
    if (e3 == null) return e3;
    var r3 = [], i3 = 0;
    return N2(e3, r3, ``, ``, function(e4) {
      return t3.call(n3, e4, i3++);
    }), r3;
  }
  function F2(e3) {
    if (e3._status === -1) {
      var t3 = e3._result;
      t3 = t3(), t3.then(function(t4) {
        (e3._status === 0 || e3._status === -1) && (e3._status = 1, e3._result = t4);
      }, function(t4) {
        (e3._status === 0 || e3._status === -1) && (e3._status = 2, e3._result = t4);
      }), e3._status === -1 && (e3._status = 0, e3._result = t3);
    }
    if (e3._status === 1) return e3._result.default;
    throw e3._result;
  }
  var I2 = typeof reportError == `function` ? reportError : function(e3) {
    if (typeof window == `object` && typeof window.ErrorEvent == `function`) {
      var t3 = new window.ErrorEvent(`error`, { bubbles: true, cancelable: true, message: typeof e3 == `object` && e3 && typeof e3.message == `string` ? String(e3.message) : String(e3), error: e3 });
      if (!window.dispatchEvent(t3)) return;
    } else if (typeof process == `object` && typeof process.emit == `function`) {
      process.emit(`uncaughtException`, e3);
      return;
    }
    console.error(e3);
  }, L2 = { map: P2, forEach: function(e3, t3, n3) {
    P2(e3, function() {
      t3.apply(this, arguments);
    }, n3);
  }, count: function(e3) {
    var t3 = 0;
    return P2(e3, function() {
      t3++;
    }), t3;
  }, toArray: function(e3) {
    return P2(e3, function(e4) {
      return e4;
    }) || [];
  }, only: function(e3) {
    if (!O2(e3)) throw Error(`React.Children.only expected to receive a single React element child.`);
    return e3;
  } };
  e2.Activity = f2, e2.Children = L2, e2.Component = v2, e2.Fragment = r2, e2.Profiler = a2, e2.PureComponent = b2, e2.StrictMode = i2, e2.Suspense = l2, e2.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = w2, e2.__COMPILER_RUNTIME = { __proto__: null, c: function(e3) {
    return w2.H.useMemoCache(e3);
  } }, e2.cache = function(e3) {
    return function() {
      return e3.apply(null, arguments);
    };
  }, e2.cacheSignal = function() {
    return null;
  }, e2.cloneElement = function(e3, t3, n3) {
    if (e3 == null) throw Error(`The argument must be a React element, but you passed ` + e3 + `.`);
    var r3 = g2({}, e3.props), i3 = e3.key;
    if (t3 != null) for (a3 in t3.key !== void 0 && (i3 = `` + t3.key), t3) !T2.call(t3, a3) || a3 === `key` || a3 === `__self` || a3 === `__source` || a3 === `ref` && t3.ref === void 0 || (r3[a3] = t3[a3]);
    var a3 = arguments.length - 2;
    if (a3 === 1) r3.children = n3;
    else if (1 < a3) {
      for (var o3 = Array(a3), s3 = 0; s3 < a3; s3++) o3[s3] = arguments[s3 + 2];
      r3.children = o3;
    }
    return E2(e3.type, i3, r3);
  }, e2.createContext = function(e3) {
    return e3 = { $$typeof: s2, _currentValue: e3, _currentValue2: e3, _threadCount: 0, Provider: null, Consumer: null }, e3.Provider = e3, e3.Consumer = { $$typeof: o2, _context: e3 }, e3;
  }, e2.createElement = function(e3, t3, n3) {
    var r3, i3 = {}, a3 = null;
    if (t3 != null) for (r3 in t3.key !== void 0 && (a3 = `` + t3.key), t3) T2.call(t3, r3) && r3 !== `key` && r3 !== `__self` && r3 !== `__source` && (i3[r3] = t3[r3]);
    var o3 = arguments.length - 2;
    if (o3 === 1) i3.children = n3;
    else if (1 < o3) {
      for (var s3 = Array(o3), c3 = 0; c3 < o3; c3++) s3[c3] = arguments[c3 + 2];
      i3.children = s3;
    }
    if (e3 && e3.defaultProps) for (r3 in o3 = e3.defaultProps, o3) i3[r3] === void 0 && (i3[r3] = o3[r3]);
    return E2(e3, a3, i3);
  }, e2.createRef = function() {
    return { current: null };
  }, e2.forwardRef = function(e3) {
    return { $$typeof: c2, render: e3 };
  }, e2.isValidElement = O2, e2.lazy = function(e3) {
    return { $$typeof: d2, _payload: { _status: -1, _result: e3 }, _init: F2 };
  }, e2.memo = function(e3, t3) {
    return { $$typeof: u2, type: e3, compare: t3 === void 0 ? null : t3 };
  }, e2.startTransition = function(e3) {
    var t3 = w2.T, n3 = {};
    w2.T = n3;
    try {
      var r3 = e3(), i3 = w2.S;
      i3 !== null && i3(n3, r3), typeof r3 == `object` && r3 && typeof r3.then == `function` && r3.then(C2, I2);
    } catch (e4) {
      I2(e4);
    } finally {
      t3 !== null && n3.types !== null && (t3.types = n3.types), w2.T = t3;
    }
  }, e2.unstable_useCacheRefresh = function() {
    return w2.H.useCacheRefresh();
  }, e2.use = function(e3) {
    return w2.H.use(e3);
  }, e2.useActionState = function(e3, t3, n3) {
    return w2.H.useActionState(e3, t3, n3);
  }, e2.useCallback = function(e3, t3) {
    return w2.H.useCallback(e3, t3);
  }, e2.useContext = function(e3) {
    return w2.H.useContext(e3);
  }, e2.useDebugValue = function() {
  }, e2.useDeferredValue = function(e3, t3) {
    return w2.H.useDeferredValue(e3, t3);
  }, e2.useEffect = function(e3, t3) {
    return w2.H.useEffect(e3, t3);
  }, e2.useEffectEvent = function(e3) {
    return w2.H.useEffectEvent(e3);
  }, e2.useId = function() {
    return w2.H.useId();
  }, e2.useImperativeHandle = function(e3, t3, n3) {
    return w2.H.useImperativeHandle(e3, t3, n3);
  }, e2.useInsertionEffect = function(e3, t3) {
    return w2.H.useInsertionEffect(e3, t3);
  }, e2.useLayoutEffect = function(e3, t3) {
    return w2.H.useLayoutEffect(e3, t3);
  }, e2.useMemo = function(e3, t3) {
    return w2.H.useMemo(e3, t3);
  }, e2.useOptimistic = function(e3, t3) {
    return w2.H.useOptimistic(e3, t3);
  }, e2.useReducer = function(e3, t3, n3) {
    return w2.H.useReducer(e3, t3, n3);
  }, e2.useRef = function(e3) {
    return w2.H.useRef(e3);
  }, e2.useState = function(e3) {
    return w2.H.useState(e3);
  }, e2.useSyncExternalStore = function(e3, t3, n3) {
    return w2.H.useSyncExternalStore(e3, t3, n3);
  }, e2.useTransition = function() {
    return w2.H.useTransition();
  }, e2.version = `19.2.8`;
}), r = t((e2, t2) => {
  t2.exports = n();
}), i = t((e2) => {
  var t2 = r();
  function n2(e3) {
    var t3 = `https://react.dev/errors/` + e3;
    if (1 < arguments.length) {
      t3 += `?args[]=` + encodeURIComponent(arguments[1]);
      for (var n3 = 2; n3 < arguments.length; n3++) t3 += `&args[]=` + encodeURIComponent(arguments[n3]);
    }
    return `Minified React error #` + e3 + `; visit ` + t3 + ` for the full message or use the non-minified dev environment for full errors and additional helpful warnings.`;
  }
  function i2() {
  }
  var a2 = { d: { f: i2, r: function() {
    throw Error(n2(522));
  }, D: i2, C: i2, L: i2, m: i2, X: i2, S: i2, M: i2 }, p: 0, findDOMNode: null }, o2 = Symbol.for(`react.portal`);
  function s2(e3, t3, n3) {
    var r2 = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
    return { $$typeof: o2, key: r2 == null ? null : `` + r2, children: e3, containerInfo: t3, implementation: n3 };
  }
  var c2 = t2.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  function l2(e3, t3) {
    if (e3 === `font`) return ``;
    if (typeof t3 == `string`) return t3 === `use-credentials` ? t3 : ``;
  }
  e2.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = a2, e2.createPortal = function(e3, t3) {
    var r2 = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
    if (!t3 || t3.nodeType !== 1 && t3.nodeType !== 9 && t3.nodeType !== 11) throw Error(n2(299));
    return s2(e3, t3, null, r2);
  }, e2.flushSync = function(e3) {
    var t3 = c2.T, n3 = a2.p;
    try {
      if (c2.T = null, a2.p = 2, e3) return e3();
    } finally {
      c2.T = t3, a2.p = n3, a2.d.f();
    }
  }, e2.preconnect = function(e3, t3) {
    typeof e3 == `string` && (t3 ? (t3 = t3.crossOrigin, t3 = typeof t3 == `string` ? t3 === `use-credentials` ? t3 : `` : void 0) : t3 = null, a2.d.C(e3, t3));
  }, e2.prefetchDNS = function(e3) {
    typeof e3 == `string` && a2.d.D(e3);
  }, e2.preinit = function(e3, t3) {
    if (typeof e3 == `string` && t3 && typeof t3.as == `string`) {
      var n3 = t3.as, r2 = l2(n3, t3.crossOrigin), i3 = typeof t3.integrity == `string` ? t3.integrity : void 0, o3 = typeof t3.fetchPriority == `string` ? t3.fetchPriority : void 0;
      n3 === `style` ? a2.d.S(e3, typeof t3.precedence == `string` ? t3.precedence : void 0, { crossOrigin: r2, integrity: i3, fetchPriority: o3 }) : n3 === `script` && a2.d.X(e3, { crossOrigin: r2, integrity: i3, fetchPriority: o3, nonce: typeof t3.nonce == `string` ? t3.nonce : void 0 });
    }
  }, e2.preinitModule = function(e3, t3) {
    if (typeof e3 == `string`) {
      if (typeof t3 == `object` && t3) {
        if (t3.as == null || t3.as === `script`) {
          var n3 = l2(t3.as, t3.crossOrigin);
          a2.d.M(e3, { crossOrigin: n3, integrity: typeof t3.integrity == `string` ? t3.integrity : void 0, nonce: typeof t3.nonce == `string` ? t3.nonce : void 0 });
        }
      } else t3 ?? a2.d.M(e3);
    }
  }, e2.preload = function(e3, t3) {
    if (typeof e3 == `string` && typeof t3 == `object` && t3 && typeof t3.as == `string`) {
      var n3 = t3.as, r2 = l2(n3, t3.crossOrigin);
      a2.d.L(e3, n3, { crossOrigin: r2, integrity: typeof t3.integrity == `string` ? t3.integrity : void 0, nonce: typeof t3.nonce == `string` ? t3.nonce : void 0, type: typeof t3.type == `string` ? t3.type : void 0, fetchPriority: typeof t3.fetchPriority == `string` ? t3.fetchPriority : void 0, referrerPolicy: typeof t3.referrerPolicy == `string` ? t3.referrerPolicy : void 0, imageSrcSet: typeof t3.imageSrcSet == `string` ? t3.imageSrcSet : void 0, imageSizes: typeof t3.imageSizes == `string` ? t3.imageSizes : void 0, media: typeof t3.media == `string` ? t3.media : void 0 });
    }
  }, e2.preloadModule = function(e3, t3) {
    if (typeof e3 == `string`) {
      if (t3) {
        var n3 = l2(t3.as, t3.crossOrigin);
        a2.d.m(e3, { as: typeof t3.as == `string` && t3.as !== `script` ? t3.as : void 0, crossOrigin: n3, integrity: typeof t3.integrity == `string` ? t3.integrity : void 0 });
      } else a2.d.m(e3);
    }
  }, e2.requestFormReset = function(e3) {
    a2.d.r(e3);
  }, e2.unstable_batchedUpdates = function(e3, t3) {
    return e3(t3);
  }, e2.useFormState = function(e3, t3, n3) {
    return c2.H.useFormState(e3, t3, n3);
  }, e2.useFormStatus = function() {
    return c2.H.useHostTransitionStatus();
  }, e2.version = `19.2.8`;
}), a = t((e2, t2) => {
  function n2() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > `u` || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != `function`)) try {
      __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n2);
    } catch (e3) {
      console.error(e3);
    }
  }
  n2(), t2.exports = i();
}), o = e(r(), 1), s = Object.defineProperty, c = (e2, t2) => s(e2, `name`, { value: t2, configurable: true }), l = !!(typeof window < `u` && window.document && window.document.createElement);
function u(e2, t2, { checkForDefaultPrevented: n2 = true } = {}) {
  return c(function(r2) {
    if (e2 == null ? void 0 : e2(r2), n2 === false || !r2 || !r2.defaultPrevented) return t2 == null ? void 0 : t2(r2);
  }, `handleEvent`);
}
c(u, `composeEventHandlers`);
function d(e2) {
  var _a3;
  if (!l) throw Error(`Cannot access window outside of the DOM`);
  return ((_a3 = e2 == null ? void 0 : e2.ownerDocument) == null ? void 0 : _a3.defaultView) ?? window;
}
c(d, `getOwnerWindow`);
function f(e2) {
  if (!l) throw Error(`Cannot access document outside of the DOM`);
  return (e2 == null ? void 0 : e2.ownerDocument) ?? document;
}
c(f, `getOwnerDocument`);
function p(e2, t2 = false) {
  let { activeElement: n2 } = f(e2);
  if (!(n2 == null ? void 0 : n2.nodeName)) return null;
  if (m(n2) && n2.contentDocument) return p(n2.contentDocument.body, t2);
  if (t2) {
    let e3 = n2.getAttribute(`aria-activedescendant`);
    if (e3) {
      let t3 = f(n2).getElementById(e3);
      if (t3) return t3;
    }
  }
  return n2;
}
c(p, `getActiveElement`);
function m(e2) {
  return e2.tagName === `IFRAME`;
}
c(m, `isFrame`);
var h = Object.defineProperty, g = (e2, t2) => h(e2, `name`, { value: t2, configurable: true });
function _(e2, t2) {
  if (typeof e2 == `function`) return e2(t2);
  e2 != null && (e2.current = t2);
}
g(_, `setRef`);
function v(...e2) {
  return (t2) => {
    let n2 = false, r2 = e2.map((e3) => {
      let r3 = _(e3, t2);
      return !n2 && typeof r3 == `function` && (n2 = true), r3;
    });
    if (n2) return () => {
      for (let t3 = 0; t3 < r2.length; t3++) {
        let n3 = r2[t3];
        typeof n3 == `function` ? n3() : _(e2[t3], null);
      }
    };
  };
}
g(v, `composeRefs`);
function y(...e2) {
  return o.useCallback(v(...e2), e2);
}
g(y, `useComposedRefs`);
var b = t((e2) => {
  var t2 = Symbol.for(`react.transitional.element`), n2 = Symbol.for(`react.fragment`);
  function r2(e3, n3, r3) {
    var i2 = null;
    if (r3 !== void 0 && (i2 = `` + r3), n3.key !== void 0 && (i2 = `` + n3.key), `key` in n3) for (var a2 in r3 = {}, n3) a2 !== `key` && (r3[a2] = n3[a2]);
    else r3 = n3;
    return n3 = r3.ref, { $$typeof: t2, type: e3, key: i2, ref: n3 === void 0 ? null : n3, props: r3 };
  }
  e2.Fragment = n2, e2.jsx = r2, e2.jsxs = r2;
}), x = t((e2, t2) => {
  t2.exports = b();
}), S = x(), C = Object.defineProperty, w = (e2, t2) => C(e2, `name`, { value: t2, configurable: true });
function T(e2, t2) {
  let n2 = o.createContext(t2);
  n2.displayName = e2 + `Context`;
  let r2 = w((e3) => {
    let { children: t3, ...r3 } = e3, i3 = o.useMemo(() => r3, Object.values(r3));
    return (0, S.jsx)(n2.Provider, { value: i3, children: t3 });
  }, `Provider`);
  r2.displayName = e2 + `Provider`;
  function i2(r3, i3 = {}) {
    let { optional: a2 = false } = i3, s2 = o.useContext(n2);
    if (s2) return s2;
    if (t2 !== void 0) return t2;
    if (!a2) throw Error(`\`${r3}\` must be used within \`${e2}\``);
  }
  return w(i2, `useContext`), [r2, i2];
}
w(T, `createContext`);
function E(e2, t2 = []) {
  let n2 = [];
  function r2(t3, r3) {
    let i3 = o.createContext(r3);
    i3.displayName = t3 + `Context`;
    let a2 = n2.length;
    n2 = [...n2, r3];
    let s2 = w((t4) => {
      var _a3;
      let { scope: n3, children: r4, ...s3 } = t4, c3 = ((_a3 = n3 == null ? void 0 : n3[e2]) == null ? void 0 : _a3[a2]) || i3, l2 = o.useMemo(() => s3, Object.values(s3));
      return (0, S.jsx)(c3.Provider, { value: l2, children: r4 });
    }, `Provider`);
    s2.displayName = t3 + `Provider`;
    function c2(n3, s3, c3 = {}) {
      var _a3;
      let { optional: l2 = false } = c3, u2 = ((_a3 = s3 == null ? void 0 : s3[e2]) == null ? void 0 : _a3[a2]) || i3, d2 = o.useContext(u2);
      if (d2) return d2;
      if (r3 !== void 0) return r3;
      if (!l2) throw Error(`\`${n3}\` must be used within \`${t3}\``);
    }
    return w(c2, `useContext`), [s2, c2];
  }
  w(r2, `createContext`);
  let i2 = w(() => {
    let t3 = n2.map((e3) => o.createContext(e3));
    return w(function(n3) {
      let r3 = (n3 == null ? void 0 : n3[e2]) || t3;
      return o.useMemo(() => ({ [`__scope${e2}`]: { ...n3, [e2]: r3 } }), [n3, r3]);
    }, `useScope`);
  }, `createScope`);
  return i2.scopeName = e2, [r2, D(i2, ...t2)];
}
w(E, `createContextScope`);
function D(...e2) {
  let t2 = e2[0];
  if (e2.length === 1) return t2;
  let n2 = w(() => {
    let n3 = e2.map((e3) => ({ useScope: e3(), scopeName: e3.scopeName }));
    return w(function(e3) {
      let r2 = n3.reduce((t3, { useScope: n4, scopeName: r3 }) => {
        let i2 = n4(e3)[`__scope${r3}`];
        return { ...t3, ...i2 };
      }, {});
      return o.useMemo(() => ({ [`__scope${t2.scopeName}`]: r2 }), [r2]);
    }, `useComposedScopes`);
  }, `createScope`);
  return n2.scopeName = t2.scopeName, n2;
}
w(D, `composeContextScopes`);
var O = e(a(), 1), k = Object.defineProperty, A = (e2, t2) => k(e2, `name`, { value: t2, configurable: true });
function j(e2) {
  let t2 = o.forwardRef((t3, n2) => {
    let { children: r2, ...i2 } = t3, a2 = null, s2 = false, c2 = [];
    te(r2) && typeof ae == `function` && (r2 = ae(r2._payload)), o.Children.forEach(r2, (e3) => {
      var _a3;
      if (R(e3)) {
        s2 = true;
        let t4 = e3, n3 = `child` in t4.props ? t4.props.child : t4.props.children;
        te(n3) && typeof ae == `function` && (n3 = ae(n3._payload)), a2 = F(t4, n3), c2.push((_a3 = a2 == null ? void 0 : a2.props) == null ? void 0 : _a3.children);
      } else c2.push(e3);
    }), a2 ? a2 = o.cloneElement(a2, void 0, c2) : !s2 && o.Children.count(r2) === 1 && o.isValidElement(r2) && (a2 = r2);
    let l2 = a2 ? L(a2) : void 0, u2 = y(n2, l2);
    if (!a2) {
      if (r2 || r2 === 0) throw Error(s2 ? ie(e2) : re(e2));
      return r2;
    }
    let d2 = I(i2, a2.props ?? {});
    return a2.type !== o.Fragment && (d2.ref = n2 ? u2 : l2), o.cloneElement(a2, d2);
  });
  return t2.displayName = `${e2}.Slot`, t2;
}
A(j, `createSlot`);
var M = j(`Slot`), N = Symbol.for(`radix.slottable`);
function P(e2) {
  let t2 = A((e3) => `child` in e3 ? e3.children(e3.child) : e3.children, `Slottable`);
  return t2.displayName = `${e2}.Slottable`, t2.__radixId = N, t2;
}
A(P, `createSlottable`);
var F = A((e2, t2) => {
  if (`child` in e2.props) {
    let t3 = e2.props.child;
    return o.isValidElement(t3) ? o.cloneElement(t3, void 0, e2.props.children(t3.props.children)) : null;
  }
  return o.isValidElement(t2) ? t2 : null;
}, `getSlottableElementFromSlottable`);
function I(e2, t2) {
  let n2 = { ...t2 };
  for (let r2 in t2) {
    let i2 = e2[r2], a2 = t2[r2];
    /^on[A-Z]/.test(r2) ? i2 && a2 ? n2[r2] = (...e3) => {
      let t3 = a2(...e3);
      return i2(...e3), t3;
    } : i2 && (n2[r2] = i2) : r2 === `style` ? n2[r2] = { ...i2, ...a2 } : r2 === `className` && (n2[r2] = [i2, a2].filter(Boolean).join(` `));
  }
  return { ...e2, ...n2 };
}
A(I, `mergeProps`);
function L(e2) {
  var _a3, _b;
  let t2 = (_a3 = Object.getOwnPropertyDescriptor(e2.props, `ref`)) == null ? void 0 : _a3.get, n2 = t2 && `isReactWarning` in t2 && t2.isReactWarning;
  return n2 ? e2.ref : (t2 = (_b = Object.getOwnPropertyDescriptor(e2, `ref`)) == null ? void 0 : _b.get, n2 = t2 && `isReactWarning` in t2 && t2.isReactWarning, n2 ? e2.props.ref : e2.props.ref || e2.ref);
}
A(L, `getElementRef`);
function R(e2) {
  return o.isValidElement(e2) && typeof e2.type == `function` && `__radixId` in e2.type && e2.type.__radixId === N;
}
A(R, `isSlottable`);
var ee = Symbol.for(`react.lazy`);
function te(e2) {
  return typeof e2 == `object` && !!e2 && `$$typeof` in e2 && e2.$$typeof === ee && `_payload` in e2 && ne(e2._payload);
}
A(te, `isLazyComponent`);
function ne(e2) {
  return typeof e2 == `object` && !!e2 && `then` in e2;
}
A(ne, `isPromiseLike`);
var re = A((e2) => `${e2} failed to slot onto its children. Expected a single React element child or \`Slottable\`.`, `createSlotError`), ie = A((e2) => `${e2} failed to slot onto its \`Slottable\`. Expected \`Slottable\` to receive a single React element child.`, `createSlottableError`), ae = o.use, oe = Object.defineProperty, se = (e2, t2) => oe(e2, `name`, { value: t2, configurable: true }), z = [`a`, `button`, `div`, `form`, `h2`, `h3`, `img`, `input`, `label`, `li`, `nav`, `ol`, `p`, `select`, `span`, `svg`, `ul`].reduce((e2, t2) => {
  let n2 = j(`Primitive.${t2}`), r2 = o.forwardRef((e3, r3) => {
    let { asChild: i2, ...a2 } = e3, o2 = i2 ? n2 : t2;
    return typeof window < `u` && (window[Symbol.for(`radix-ui`)] = true), (0, S.jsx)(o2, { ...a2, ref: r3 });
  });
  return r2.displayName = `Primitive.${t2}`, { ...e2, [t2]: r2 };
}, {});
function ce(e2, t2) {
  e2 && O.flushSync(() => e2.dispatchEvent(t2));
}
se(ce, `dispatchDiscreteCustomEvent`);
var le = Object.defineProperty, ue = (e2, t2) => le(e2, `name`, { value: t2, configurable: true });
function B(e2) {
  let t2 = o.useRef(e2);
  return o.useEffect(() => {
    t2.current = e2;
  }), o.useMemo(() => (...e3) => {
    var _a3;
    return (_a3 = t2.current) == null ? void 0 : _a3.call(t2, ...e3);
  }, []);
}
ue(B, `useCallbackRef`);
var de = Object.defineProperty, V = (e2, t2) => de(e2, `name`, { value: t2, configurable: true }), fe = `dismissableLayer.update`, pe = `dismissableLayer.pointerDownOutside`, me = `dismissableLayer.focusOutside`, he, ge = o.createContext({ layers: /* @__PURE__ */ new Set(), layersWithOutsidePointerEventsDisabled: /* @__PURE__ */ new Set(), branches: /* @__PURE__ */ new Set(), dismissableSurfaces: /* @__PURE__ */ new Set() }), _e = o.forwardRef(V(function(e2, t2) {
  let { disableOutsidePointerEvents: n2 = false, deferPointerDownOutside: r2 = false, onEscapeKeyDown: i2, onPointerDownOutside: a2, onFocusOutside: s2, onInteractOutside: c2, onDismiss: l2, ...d2 } = e2, f2 = o.useContext(ge), [p2, m2] = o.useState(null), h2 = (p2 == null ? void 0 : p2.ownerDocument) ?? (globalThis == null ? void 0 : globalThis.document), [, g2] = o.useState({}), _2 = y(t2, m2), v2 = Array.from(f2.layers), [b2] = [...f2.layersWithOutsidePointerEventsDisabled].slice(-1), x2 = b2 ? v2.indexOf(b2) : -1, C2 = p2 ? v2.indexOf(p2) : -1, w2 = f2.layersWithOutsidePointerEventsDisabled.size > 0, T2 = C2 >= x2, E2 = o.useRef(false), D2 = be((e3) => {
    a2 == null ? void 0 : a2(e3), c2 == null ? void 0 : c2(e3), e3.defaultPrevented || (l2 == null ? void 0 : l2());
  }, { ownerDocument: h2, deferPointerDownOutside: r2, isDeferredPointerDownOutsideRef: E2, dismissableSurfaces: f2.dismissableSurfaces, shouldHandlePointerDownOutside: o.useCallback((e3) => {
    if (!(e3 instanceof Node)) return false;
    let t3 = [...f2.branches].some((t4) => t4.contains(e3));
    return T2 && !t3;
  }, [f2.branches, T2]) }), O2 = xe((e3) => {
    if (r2 && E2.current) return;
    let t3 = e3.target;
    [...f2.branches].some((e4) => e4.contains(t3)) || (s2 == null ? void 0 : s2(e3), c2 == null ? void 0 : c2(e3), e3.defaultPrevented || (l2 == null ? void 0 : l2()));
  }, h2), k2 = p2 ? C2 === v2.length - 1 : false, A2 = B((e3) => {
    e3.key === `Escape` && (i2 == null ? void 0 : i2(e3), !e3.defaultPrevented && l2 && (e3.preventDefault(), l2()));
  });
  return o.useEffect(() => {
    if (k2) return h2.addEventListener(`keydown`, A2, { capture: true }), () => h2.removeEventListener(`keydown`, A2, { capture: true });
  }, [h2, k2, A2]), o.useEffect(() => {
    if (p2) return n2 && (f2.layersWithOutsidePointerEventsDisabled.size === 0 && (he = h2.body.style.pointerEvents, h2.body.style.pointerEvents = `none`), f2.layersWithOutsidePointerEventsDisabled.add(p2)), f2.layers.add(p2), Se(), () => {
      n2 && (f2.layersWithOutsidePointerEventsDisabled.delete(p2), f2.layersWithOutsidePointerEventsDisabled.size === 0 && (h2.body.style.pointerEvents = he));
    };
  }, [p2, h2, n2, f2]), o.useEffect(() => () => {
    p2 && (f2.layers.delete(p2), f2.layersWithOutsidePointerEventsDisabled.delete(p2), Se());
  }, [p2, f2]), o.useEffect(() => {
    let e3 = V(() => g2({}), `handleUpdate`);
    return document.addEventListener(fe, e3), () => document.removeEventListener(fe, e3);
  }, []), (0, S.jsx)(z.div, { ...d2, ref: _2, style: { pointerEvents: w2 ? T2 ? `auto` : `none` : void 0, ...e2.style }, onFocusCapture: u(e2.onFocusCapture, O2.onFocusCapture), onBlurCapture: u(e2.onBlurCapture, O2.onBlurCapture), onPointerDownCapture: u(e2.onPointerDownCapture, D2.onPointerDownCapture) });
}, `DismissableLayer`));
function ve() {
  let e2 = o.useContext(ge), [t2, n2] = o.useState(null);
  return o.useEffect(() => {
    if (t2) return e2.dismissableSurfaces.add(t2), () => {
      e2.dismissableSurfaces.delete(t2);
    };
  }, [t2, e2.dismissableSurfaces]), n2;
}
V(ve, `useDismissableLayerSurface`);
var ye = V(() => true, `IS_TRUE`);
function be(e2, t2) {
  let { ownerDocument: n2 = globalThis == null ? void 0 : globalThis.document, deferPointerDownOutside: r2 = false, isDeferredPointerDownOutsideRef: i2, dismissableSurfaces: a2, shouldHandlePointerDownOutside: s2 = ye } = t2, c2 = B(e2), l2 = o.useRef(false), u2 = o.useRef(false), d2 = o.useRef(/* @__PURE__ */ new Map()), f2 = o.useRef(() => {
  });
  return o.useEffect(() => {
    function e3() {
      u2.current = false, i2.current = false, d2.current.clear();
    }
    V(e3, `resetOutsideInteraction`);
    function t3() {
      return Array.from(d2.current.values()).some(Boolean);
    }
    V(t3, `isOutsideInteractionIntercepted`);
    function o2(e4) {
      if (!u2.current) return;
      let t4 = e4.target;
      t4 instanceof Node && [...a2].some((e5) => e5.contains(t4)) || d2.current.set(e4.type, true), e4.type === `click` && window.setTimeout(() => {
        u2.current && f2.current();
      }, 0);
    }
    V(o2, `handleInteractionCapture`);
    function p2(e4) {
      u2.current && d2.current.set(e4.type, false);
    }
    V(p2, `handleInteractionBubble`);
    let m2 = V((a3) => {
      if (a3.target && !l2.current) {
        let o3 = function() {
          n2.removeEventListener(`click`, f2.current);
          let r3 = t3();
          e3(), r3 || Ce(pe, c2, p3, { discrete: true });
        };
        if (V(o3, `handleAndDispatchPointerDownOutsideEvent`), !s2(a3.target)) {
          n2.removeEventListener(`click`, f2.current), e3(), l2.current = false;
          return;
        }
        let p3 = { originalEvent: a3 };
        u2.current = true, i2.current = r2 && a3.button === 0, d2.current.clear(), !r2 || a3.button !== 0 ? o3() : (n2.removeEventListener(`click`, f2.current), f2.current = o3, n2.addEventListener(`click`, f2.current, { once: true }));
      } else n2.removeEventListener(`click`, f2.current), e3();
      l2.current = false;
    }, `handlePointerDown`), h2 = [`pointerup`, `mousedown`, `mouseup`, `touchstart`, `touchend`, `click`];
    for (let e4 of h2) n2.addEventListener(e4, o2, true), n2.addEventListener(e4, p2);
    let g2 = window.setTimeout(() => {
      n2.addEventListener(`pointerdown`, m2);
    }, 0);
    return () => {
      window.clearTimeout(g2), n2.removeEventListener(`pointerdown`, m2), n2.removeEventListener(`click`, f2.current);
      for (let e4 of h2) n2.removeEventListener(e4, o2, true), n2.removeEventListener(e4, p2);
    };
  }, [n2, c2, r2, i2, a2, s2]), { onPointerDownCapture: V(() => l2.current = true, `onPointerDownCapture`) };
}
V(be, `usePointerDownOutside`);
function xe(e2, t2 = globalThis == null ? void 0 : globalThis.document) {
  let n2 = B(e2), r2 = o.useRef(false);
  return o.useEffect(() => {
    let e3 = V((e4) => {
      e4.target && !r2.current && Ce(me, n2, { originalEvent: e4 }, { discrete: false });
    }, `handleFocus`);
    return t2.addEventListener(`focusin`, e3), () => t2.removeEventListener(`focusin`, e3);
  }, [t2, n2]), { onFocusCapture: V(() => r2.current = true, `onFocusCapture`), onBlurCapture: V(() => r2.current = false, `onBlurCapture`) };
}
V(xe, `useFocusOutside`);
function Se() {
  let e2 = new CustomEvent(fe);
  document.dispatchEvent(e2);
}
V(Se, `dispatchUpdate`);
function Ce(e2, t2, n2, { discrete: r2 }) {
  let i2 = n2.originalEvent.target, a2 = new CustomEvent(e2, { bubbles: false, cancelable: true, detail: n2 });
  t2 && i2.addEventListener(e2, t2, { once: true }), r2 ? ce(i2, a2) : i2.dispatchEvent(a2);
}
V(Ce, `handleAndDispatchCustomEvent`);
var we = Object.defineProperty, Te = (e2, t2) => we(e2, `name`, { value: t2, configurable: true }), Ee = 0, De = null;
function Oe(e2) {
  return ke(), e2.children;
}
Te(Oe, `FocusGuards`);
function ke() {
  o.useEffect(() => {
    De || (De = { start: Ae(), end: Ae() });
    let { start: e2, end: t2 } = De;
    return document.body.firstElementChild !== e2 && document.body.insertAdjacentElement(`afterbegin`, e2), document.body.lastElementChild !== t2 && document.body.insertAdjacentElement(`beforeend`, t2), Ee++, () => {
      Ee === 1 && (De == null ? void 0 : De.start.remove(), De == null ? void 0 : De.end.remove(), De = null), Ee = Math.max(0, Ee - 1);
    };
  }, []);
}
Te(ke, `useFocusGuards`);
function Ae() {
  let e2 = document.createElement(`span`);
  return e2.setAttribute(`data-radix-focus-guard`, ``), e2.tabIndex = 0, e2.style.outline = `none`, e2.style.opacity = `0`, e2.style.position = `fixed`, e2.style.pointerEvents = `none`, e2;
}
Te(Ae, `createFocusGuard`);
var je = Object.defineProperty, H = (e2, t2) => je(e2, `name`, { value: t2, configurable: true }), Me = `focusScope.autoFocusOnMount`, Ne = `focusScope.autoFocusOnUnmount`, Pe = { bubbles: false, cancelable: true }, Fe = o.forwardRef(H(function(e2, t2) {
  let { loop: n2 = false, trapped: r2 = false, onMountAutoFocus: i2, onUnmountAutoFocus: a2, ...s2 } = e2, [c2, l2] = o.useState(null), u2 = B(i2), d2 = B(a2), f2 = o.useRef(null), p2 = y(t2, l2), m2 = o.useRef({ paused: false, pause() {
    this.paused = true;
  }, resume() {
    this.paused = false;
  } }).current;
  o.useEffect(() => {
    if (r2) {
      let e3 = function(e4) {
        if (m2.paused || !c2) return;
        let t4 = e4.target;
        c2.contains(t4) ? f2.current = t4 : He(f2.current, { select: true });
      }, t3 = function(e4) {
        if (m2.paused || !c2) return;
        let t4 = e4.relatedTarget;
        t4 !== null && (c2.contains(t4) || He(f2.current, { select: true }));
      }, n3 = function(e4) {
        if (document.activeElement === document.body) for (let t4 of e4) t4.removedNodes.length > 0 && He(c2);
      };
      H(e3, `handleFocusIn`), H(t3, `handleFocusOut`), H(n3, `handleMutations`), document.addEventListener(`focusin`, e3), document.addEventListener(`focusout`, t3);
      let r3 = new MutationObserver(n3);
      return c2 && r3.observe(c2, { childList: true, subtree: true }), () => {
        document.removeEventListener(`focusin`, e3), document.removeEventListener(`focusout`, t3), r3.disconnect();
      };
    }
  }, [r2, c2, m2.paused]), o.useEffect(() => {
    if (c2) {
      Ue.add(m2);
      let e3 = document.activeElement;
      if (!c2.contains(e3)) {
        let t3 = new CustomEvent(Me, Pe);
        c2.addEventListener(Me, u2), c2.dispatchEvent(t3), t3.defaultPrevented || (Ie(Ke(Re(c2)), { select: true }), document.activeElement === e3 && He(c2));
      }
      return () => {
        c2.removeEventListener(Me, u2), setTimeout(() => {
          let t3 = new CustomEvent(Ne, Pe);
          c2.addEventListener(Ne, d2), c2.dispatchEvent(t3), t3.defaultPrevented || He(e3 ?? document.body, { select: true }), c2.removeEventListener(Ne, d2), Ue.remove(m2);
        }, 0);
      };
    }
  }, [c2, u2, d2, m2]);
  let h2 = o.useCallback((e3) => {
    if (!n2 && !r2 || m2.paused) return;
    let t3 = e3.key === `Tab` && !e3.altKey && !e3.ctrlKey && !e3.metaKey, i3 = document.activeElement;
    if (t3 && i3) {
      let t4 = e3.currentTarget, [r3, a3] = Le(t4);
      r3 && a3 ? !e3.shiftKey && i3 === a3 ? (e3.preventDefault(), n2 && He(r3, { select: true })) : e3.shiftKey && i3 === r3 && (e3.preventDefault(), n2 && He(a3, { select: true })) : i3 === t4 && e3.preventDefault();
    }
  }, [n2, r2, m2.paused]);
  return (0, S.jsx)(z.div, { tabIndex: -1, ...s2, ref: p2, onKeyDown: h2 });
}, `FocusScope`));
function Ie(e2, { select: t2 = false } = {}) {
  let n2 = document.activeElement;
  for (let r2 of e2) if (He(r2, { select: t2 }), document.activeElement !== n2) return;
}
H(Ie, `focusFirst`);
function Le(e2) {
  let t2 = Re(e2);
  return [ze(t2, e2), ze(t2.reverse(), e2)];
}
H(Le, `getTabbableEdges`);
function Re(e2) {
  let t2 = [], n2 = document.createTreeWalker(e2, NodeFilter.SHOW_ELEMENT, { acceptNode: H((e3) => {
    let t3 = e3.tagName === `INPUT` && e3.type === `hidden`;
    return e3.disabled || e3.hidden || t3 ? NodeFilter.FILTER_SKIP : e3.tabIndex >= 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
  }, `acceptNode`) });
  for (; n2.nextNode(); ) t2.push(n2.currentNode);
  return t2;
}
H(Re, `getTabbableCandidates`);
function ze(e2, t2) {
  let n2 = typeof t2.checkVisibility == `function` && t2.checkVisibility({ checkVisibilityCSS: true });
  for (let r2 of e2) if (!(n2 ? !r2.checkVisibility({ checkVisibilityCSS: true }) : Be(r2, { upTo: t2 }))) return r2;
}
H(ze, `findVisible`);
function Be(e2, { upTo: t2 }) {
  if (getComputedStyle(e2).visibility === `hidden`) return true;
  for (; e2; ) {
    if (t2 !== void 0 && e2 === t2) return false;
    if (getComputedStyle(e2).display === `none`) return true;
    e2 = e2.parentElement;
  }
  return false;
}
H(Be, `isHidden`);
function Ve(e2) {
  return e2 instanceof HTMLInputElement && `select` in e2;
}
H(Ve, `isSelectableInput`);
function He(e2, { select: t2 = false } = {}) {
  if (e2 && e2.focus) {
    let n2 = document.activeElement;
    e2.focus({ preventScroll: true }), e2 !== n2 && Ve(e2) && t2 && e2.select();
  }
}
H(He, `focus`);
var Ue = We();
function We() {
  let e2 = [];
  return { add(t2) {
    let n2 = e2[0];
    t2 !== n2 && (n2 == null ? void 0 : n2.pause()), e2 = Ge(e2, t2), e2.unshift(t2);
  }, remove(t2) {
    var _a3;
    e2 = Ge(e2, t2), (_a3 = e2[0]) == null ? void 0 : _a3.resume();
  } };
}
H(We, `createFocusScopesStack`);
function Ge(e2, t2) {
  let n2 = [...e2], r2 = n2.indexOf(t2);
  return r2 !== -1 && n2.splice(r2, 1), n2;
}
H(Ge, `arrayRemove`);
function Ke(e2) {
  return e2.filter((e3) => e3.tagName !== `A`);
}
H(Ke, `removeLinks`);
var U = (globalThis == null ? void 0 : globalThis.document) ? o.useLayoutEffect : () => {
}, qe = Object.defineProperty, Je = (e2, t2) => qe(e2, `name`, { value: t2, configurable: true }), Ye = o.useId || (() => void 0), Xe = 0;
function W(e2) {
  let [t2, n2] = o.useState(Ye());
  return U(() => {
    e2 || n2((e3) => e3 ?? String(Xe++));
  }, [e2]), e2 || (t2 ? `radix-${t2}` : ``);
}
Je(W, `useId`);
var Ze = [`top`, `right`, `bottom`, `left`], Qe = Math.min, $e = Math.max, et = Math.round, tt = Math.floor, nt = (e2) => ({ x: e2, y: e2 }), rt = { left: `right`, right: `left`, bottom: `top`, top: `bottom` };
function it(e2, t2, n2) {
  return $e(e2, Qe(t2, n2));
}
function at(e2, t2) {
  return typeof e2 == `function` ? e2(t2) : e2;
}
function ot(e2) {
  return e2.split(`-`)[0];
}
function st(e2) {
  return e2.split(`-`)[1];
}
function ct(e2) {
  return e2 === `x` ? `y` : `x`;
}
function lt(e2) {
  return e2 === `y` ? `height` : `width`;
}
function ut(e2) {
  let t2 = e2[0];
  return t2 === `t` || t2 === `b` ? `y` : `x`;
}
function dt(e2) {
  return ct(ut(e2));
}
function ft(e2, t2, n2) {
  n2 === void 0 && (n2 = false);
  let r2 = st(e2), i2 = dt(e2), a2 = lt(i2), o2 = i2 === `x` ? r2 === (n2 ? `end` : `start`) ? `right` : `left` : r2 === `start` ? `bottom` : `top`;
  return t2.reference[a2] > t2.floating[a2] && (o2 = xt(o2)), [o2, xt(o2)];
}
function pt(e2) {
  let t2 = xt(e2);
  return [mt(e2), t2, mt(t2)];
}
function mt(e2) {
  return e2.includes(`start`) ? e2.replace(`start`, `end`) : e2.replace(`end`, `start`);
}
var ht = [`left`, `right`], gt = [`right`, `left`], _t = [`top`, `bottom`], vt = [`bottom`, `top`];
function yt(e2, t2, n2) {
  switch (e2) {
    case `top`:
    case `bottom`:
      return n2 ? t2 ? gt : ht : t2 ? ht : gt;
    case `left`:
    case `right`:
      return t2 ? _t : vt;
    default:
      return [];
  }
}
function bt(e2, t2, n2, r2) {
  let i2 = st(e2), a2 = yt(ot(e2), n2 === `start`, r2);
  return i2 && (a2 = a2.map((e3) => e3 + `-` + i2), t2 && (a2 = a2.concat(a2.map(mt)))), a2;
}
function xt(e2) {
  let t2 = ot(e2);
  return rt[t2] + e2.slice(t2.length);
}
function St(e2) {
  return { top: e2.top ?? 0, right: e2.right ?? 0, bottom: e2.bottom ?? 0, left: e2.left ?? 0 };
}
function Ct(e2) {
  return typeof e2 == `number` ? { top: e2, right: e2, bottom: e2, left: e2 } : St(e2);
}
function wt(e2) {
  let { x: t2, y: n2, width: r2, height: i2 } = e2;
  return { width: r2, height: i2, top: n2, left: t2, right: t2 + r2, bottom: n2 + i2, x: t2, y: n2 };
}
function Tt(e2, t2, n2) {
  let { reference: r2, floating: i2 } = e2, a2 = ut(t2), o2 = dt(t2), s2 = lt(o2), c2 = ot(t2), l2 = a2 === `y`, u2 = r2.x + r2.width / 2 - i2.width / 2, d2 = r2.y + r2.height / 2 - i2.height / 2, f2 = r2[s2] / 2 - i2[s2] / 2, p2;
  switch (c2) {
    case `top`:
      p2 = { x: u2, y: r2.y - i2.height };
      break;
    case `bottom`:
      p2 = { x: u2, y: r2.y + r2.height };
      break;
    case `right`:
      p2 = { x: r2.x + r2.width, y: d2 };
      break;
    case `left`:
      p2 = { x: r2.x - i2.width, y: d2 };
      break;
    default:
      p2 = { x: r2.x, y: r2.y };
  }
  let m2 = st(t2);
  return m2 && (p2[o2] += f2 * (m2 === `end` ? 1 : -1) * (n2 && l2 ? -1 : 1)), p2;
}
async function Et(e2, t2) {
  t2 === void 0 && (t2 = {});
  let { x: n2, y: r2, platform: i2, rects: a2, elements: o2, strategy: s2 } = e2, { boundary: c2 = `clippingAncestors`, rootBoundary: l2 = `viewport`, elementContext: u2 = `floating`, altBoundary: d2 = false, padding: f2 = 0 } = at(t2, e2), p2 = Ct(f2), m2 = o2[d2 ? u2 === `floating` ? `reference` : `floating` : u2], h2 = wt(await i2.getClippingRect({ element: await (i2.isElement == null ? void 0 : i2.isElement(m2)) ?? true ? m2 : m2.contextElement || await (i2.getDocumentElement == null ? void 0 : i2.getDocumentElement(o2.floating)), boundary: c2, rootBoundary: l2, strategy: s2 })), g2 = u2 === `floating` ? { x: n2, y: r2, width: a2.floating.width, height: a2.floating.height } : a2.reference, _2 = await (i2.getOffsetParent == null ? void 0 : i2.getOffsetParent(o2.floating)), v2 = await (i2.isElement == null ? void 0 : i2.isElement(_2)) && await (i2.getScale == null ? void 0 : i2.getScale(_2)) || { x: 1, y: 1 }, y2 = wt(i2.convertOffsetParentRelativeRectToViewportRelativeRect ? await i2.convertOffsetParentRelativeRectToViewportRelativeRect({ elements: o2, rect: g2, offsetParent: _2, strategy: s2 }) : g2);
  return { top: (h2.top - y2.top + p2.top) / v2.y, bottom: (y2.bottom - h2.bottom + p2.bottom) / v2.y, left: (h2.left - y2.left + p2.left) / v2.x, right: (y2.right - h2.right + p2.right) / v2.x };
}
var Dt = 50, Ot = async (e2, t2, n2) => {
  let { placement: r2 = `bottom`, strategy: i2 = `absolute`, middleware: a2 = [], platform: o2 } = n2, s2 = o2.detectOverflow ? o2 : { ...o2, detectOverflow: Et }, c2 = await (o2.isRTL == null ? void 0 : o2.isRTL(t2)), l2 = await o2.getElementRects({ reference: e2, floating: t2, strategy: i2 }), { x: u2, y: d2 } = Tt(l2, r2, c2), f2 = r2, p2 = 0, m2 = {};
  for (let n3 = 0; n3 < a2.length; n3++) {
    let h2 = a2[n3];
    if (!h2) continue;
    let { name: g2, fn: _2 } = h2, { x: v2, y: y2, data: b2, reset: x2 } = await _2({ x: u2, y: d2, initialPlacement: r2, placement: f2, strategy: i2, middlewareData: m2, rects: l2, platform: s2, elements: { reference: e2, floating: t2 } });
    u2 = v2 ?? u2, d2 = y2 ?? d2, m2[g2] = { ...m2[g2], ...b2 }, x2 && p2 < Dt && (p2++, typeof x2 == `object` && (x2.placement && (f2 = x2.placement), x2.rects && (l2 = x2.rects === true ? await o2.getElementRects({ reference: e2, floating: t2, strategy: i2 }) : x2.rects), { x: u2, y: d2 } = Tt(l2, f2, c2)), n3 = -1);
  }
  return { x: u2, y: d2, placement: f2, strategy: i2, middlewareData: m2 };
}, kt = (e2) => ({ name: `arrow`, options: e2, async fn(t2) {
  let { x: n2, y: r2, placement: i2, rects: a2, platform: o2, elements: s2, middlewareData: c2 } = t2, { element: l2, padding: u2 = 0 } = at(e2, t2) || {};
  if (l2 == null) return {};
  let d2 = Ct(u2), f2 = { x: n2, y: r2 }, p2 = dt(i2), m2 = lt(p2), h2 = await o2.getDimensions(l2), g2 = p2 === `y`, _2 = g2 ? `top` : `left`, v2 = g2 ? `bottom` : `right`, y2 = g2 ? `clientHeight` : `clientWidth`, b2 = a2.reference[m2] + a2.reference[p2] - f2[p2] - a2.floating[m2], x2 = f2[p2] - a2.reference[p2], S2 = await (o2.getOffsetParent == null ? void 0 : o2.getOffsetParent(l2)), C2 = S2 ? S2[y2] : 0;
  (!C2 || !await (o2.isElement == null ? void 0 : o2.isElement(S2))) && (C2 = s2.floating[y2] || a2.floating[m2]);
  let w2 = b2 / 2 - x2 / 2, T2 = C2 / 2 - h2[m2] / 2 - 1, E2 = Qe(d2[_2], T2), D2 = Qe(d2[v2], T2), O2 = C2 - h2[m2] - D2, k2 = C2 / 2 - h2[m2] / 2 + w2, A2 = it(E2, k2, O2), j2 = !c2.arrow && st(i2) != null && k2 !== A2 && a2.reference[m2] / 2 - (k2 < E2 ? E2 : D2) - h2[m2] / 2 < 0, M2 = j2 ? k2 < E2 ? k2 - E2 : k2 - O2 : 0;
  return { [p2]: f2[p2] + M2, data: { [p2]: A2, centerOffset: k2 - A2 - M2, ...j2 && { alignmentOffset: M2 } }, reset: j2 };
} }), At = function(e2) {
  return e2 === void 0 && (e2 = {}), { name: `flip`, options: e2, async fn(t2) {
    var _a3, _b, _c2, _d2;
    var n2;
    let { placement: r2, middlewareData: i2, rects: a2, initialPlacement: o2, platform: s2, elements: c2 } = t2, { mainAxis: l2 = true, crossAxis: u2 = true, fallbackPlacements: d2, fallbackStrategy: f2 = `bestFit`, fallbackAxisSideDirection: p2 = `none`, flipAlignment: m2 = true, ...h2 } = at(e2, t2);
    if ((n2 = i2.arrow) != null && n2.alignmentOffset) return {};
    let g2 = ot(r2), _2 = ut(o2), v2 = ot(o2) === o2, y2 = await (s2.isRTL == null ? void 0 : s2.isRTL(c2.floating)), b2 = d2 || (v2 || !m2 ? [xt(o2)] : pt(o2)), x2 = p2 !== `none`;
    !d2 && x2 && b2.push(...bt(o2, m2, p2, y2));
    let S2 = [o2, ...b2], C2 = await s2.detectOverflow(t2, h2), w2 = [], T2 = ((_a3 = i2.flip) == null ? void 0 : _a3.overflows) || [];
    if (l2 && w2.push(C2[g2]), u2) {
      let e3 = ft(r2, a2, y2);
      w2.push(C2[e3[0]], C2[e3[1]]);
    }
    if (T2 = [...T2, { placement: r2, overflows: w2 }], !w2.every((e3) => e3 <= 0)) {
      let e3 = (((_b = i2.flip) == null ? void 0 : _b.index) || 0) + 1, t3 = S2[e3];
      if (t3 && (u2 !== `alignment` || _2 === ut(t3) || T2.every((e4) => ut(e4.placement) !== _2 || e4.overflows[0] > 0))) return { data: { index: e3, overflows: T2 }, reset: { placement: t3 } };
      let n3 = (_c2 = T2.filter((e4) => e4.overflows[0] <= 0).sort((e4, t4) => e4.overflows[1] - t4.overflows[1])[0]) == null ? void 0 : _c2.placement;
      if (!n3) switch (f2) {
        case `bestFit`: {
          let e4 = (_d2 = T2.filter((e5) => {
            if (x2) {
              let t4 = ut(e5.placement);
              return t4 === _2 || t4 === `y`;
            }
            return true;
          }).map((e5) => [e5.placement, e5.overflows.filter((e6) => e6 > 0).reduce((e6, t4) => e6 + t4, 0)]).sort((e5, t4) => e5[1] - t4[1])[0]) == null ? void 0 : _d2[0];
          e4 && (n3 = e4);
          break;
        }
        case `initialPlacement`:
          n3 = o2;
      }
      if (r2 !== n3) return { reset: { placement: n3 } };
    }
    return {};
  } };
};
function jt(e2, t2) {
  return { top: e2.top - t2.height, right: e2.right - t2.width, bottom: e2.bottom - t2.height, left: e2.left - t2.width };
}
function Mt(e2) {
  return Ze.some((t2) => e2[t2] >= 0);
}
var Nt = function(e2) {
  return e2 === void 0 && (e2 = {}), { name: `hide`, options: e2, async fn(t2) {
    let { rects: n2, platform: r2 } = t2, { strategy: i2 = `referenceHidden`, ...a2 } = at(e2, t2);
    switch (i2) {
      case `referenceHidden`: {
        let e3 = jt(await r2.detectOverflow(t2, { ...a2, elementContext: `reference` }), n2.reference);
        return { data: { referenceHiddenOffsets: e3, referenceHidden: Mt(e3) } };
      }
      case `escaped`: {
        let e3 = jt(await r2.detectOverflow(t2, { ...a2, altBoundary: true }), n2.floating);
        return { data: { escapedOffsets: e3, escaped: Mt(e3) } };
      }
      default:
        return {};
    }
  } };
}, Pt = /* @__PURE__ */ new Set([`left`, `top`]);
async function Ft(e2, t2) {
  let { placement: n2, platform: r2, elements: i2 } = e2, a2 = await (r2.isRTL == null ? void 0 : r2.isRTL(i2.floating)), o2 = ot(n2), s2 = st(n2), c2 = ut(n2) === `y`, l2 = Pt.has(o2) ? -1 : 1, u2 = a2 && c2 ? -1 : 1, d2 = at(t2, e2), { mainAxis: f2, crossAxis: p2, alignmentAxis: m2 } = typeof d2 == `number` ? { mainAxis: d2, crossAxis: 0, alignmentAxis: null } : { mainAxis: d2.mainAxis || 0, crossAxis: d2.crossAxis || 0, alignmentAxis: d2.alignmentAxis };
  return s2 && typeof m2 == `number` && (p2 = s2 === `end` ? m2 * -1 : m2), c2 ? { x: p2 * u2, y: f2 * l2 } : { x: f2 * l2, y: p2 * u2 };
}
var It = function(e2) {
  return e2 === void 0 && (e2 = 0), { name: `offset`, options: e2, async fn(t2) {
    var _a3;
    var n2;
    let { x: r2, y: i2, placement: a2, middlewareData: o2 } = t2, s2 = await Ft(t2, e2);
    return a2 === ((_a3 = o2.offset) == null ? void 0 : _a3.placement) && (n2 = o2.arrow) != null && n2.alignmentOffset ? {} : { x: r2 + s2.x, y: i2 + s2.y, data: { ...s2, placement: a2 } };
  } };
}, Lt = function(e2) {
  return e2 === void 0 && (e2 = {}), { name: `shift`, options: e2, async fn(t2) {
    let { x: n2, y: r2, placement: i2, platform: a2 } = t2, { mainAxis: o2 = true, crossAxis: s2 = false, limiter: c2 = { fn: (e3) => {
      let { x: t3, y: n3 } = e3;
      return { x: t3, y: n3 };
    } }, ...l2 } = at(e2, t2), u2 = { x: n2, y: r2 }, d2 = await a2.detectOverflow(t2, l2), f2 = ut(i2), p2 = ct(f2), m2 = u2[p2], h2 = u2[f2], g2 = (e3, t3) => it(t3 + d2[e3 === `y` ? `top` : `left`], t3, t3 - d2[e3 === `y` ? `bottom` : `right`]);
    o2 && (m2 = g2(p2, m2)), s2 && (h2 = g2(f2, h2));
    let _2 = c2.fn({ ...t2, [p2]: m2, [f2]: h2 });
    return { ..._2, data: { x: _2.x - n2, y: _2.y - r2, enabled: { [p2]: o2, [f2]: s2 } } };
  } };
}, Rt = function(e2) {
  return e2 === void 0 && (e2 = {}), { options: e2, fn(t2) {
    var _a3, _b;
    let { x: n2, y: r2, placement: i2, rects: a2, middlewareData: o2 } = t2, { offset: s2 = 0, mainAxis: c2 = true, crossAxis: l2 = true } = at(e2, t2), u2 = { x: n2, y: r2 }, d2 = ut(i2), f2 = ct(d2), p2 = u2[f2], m2 = u2[d2], h2 = at(s2, t2), g2 = typeof h2 == `number` ? { mainAxis: h2, crossAxis: 0 } : { mainAxis: h2.mainAxis ?? 0, crossAxis: h2.crossAxis ?? 0 };
    if (c2) {
      let e3 = f2 === `y` ? `height` : `width`, t3 = a2.reference[f2] - a2.floating[e3] + g2.mainAxis, n3 = a2.reference[f2] + a2.reference[e3] - g2.mainAxis;
      p2 < t3 ? p2 = t3 : p2 > n3 && (p2 = n3);
    }
    if (l2) {
      let e3 = f2 === `y` ? `width` : `height`, t3 = Pt.has(ot(i2)), n3 = a2.reference[d2] - a2.floating[e3] + (t3 && ((_a3 = o2.offset) == null ? void 0 : _a3[d2]) || 0) + (t3 ? 0 : g2.crossAxis), r3 = a2.reference[d2] + a2.reference[e3] + (t3 ? 0 : ((_b = o2.offset) == null ? void 0 : _b[d2]) || 0) - (t3 ? g2.crossAxis : 0);
      m2 < n3 ? m2 = n3 : m2 > r3 && (m2 = r3);
    }
    return { [f2]: p2, [d2]: m2 };
  } };
}, zt = function(e2) {
  return e2 === void 0 && (e2 = {}), { name: `size`, options: e2, async fn(t2) {
    let { placement: n2, rects: r2, platform: i2, elements: a2 } = t2, { apply: o2 = () => {
    }, ...s2 } = at(e2, t2), c2 = await i2.detectOverflow(t2, s2), l2 = ot(n2), u2 = st(n2), d2 = ut(n2) === `y`, { width: f2, height: p2 } = r2.floating, m2, h2;
    l2 === `top` || l2 === `bottom` ? (m2 = l2, h2 = u2 === (await (i2.isRTL == null ? void 0 : i2.isRTL(a2.floating)) ? `start` : `end`) ? `left` : `right`) : (h2 = l2, m2 = u2 === `end` ? `top` : `bottom`);
    let g2 = p2 - c2.top - c2.bottom, _2 = f2 - c2.left - c2.right, v2 = Qe(p2 - c2[m2], g2), y2 = Qe(f2 - c2[h2], _2), b2 = t2.middlewareData.shift, x2 = !b2, S2 = v2, C2 = y2;
    b2 != null && b2.enabled.x && (C2 = _2), b2 != null && b2.enabled.y && (S2 = g2), x2 && !u2 && (d2 ? C2 = f2 - 2 * $e(c2.left, c2.right) : S2 = p2 - 2 * $e(c2.top, c2.bottom)), await o2({ ...t2, availableWidth: C2, availableHeight: S2 });
    let w2 = await i2.getDimensions(a2.floating);
    return f2 !== w2.width || p2 !== w2.height ? { reset: { rects: true } } : {};
  } };
};
function Bt() {
  return typeof window < `u`;
}
function Vt(e2) {
  return Ut(e2) ? (e2.nodeName || ``).toLowerCase() : `#document`;
}
function G(e2) {
  var t2;
  return (e2 == null || (t2 = e2.ownerDocument) == null ? void 0 : t2.defaultView) || window;
}
function Ht(e2) {
  var _a3;
  return (_a3 = (Ut(e2) ? e2.ownerDocument : e2.document) || window.document) == null ? void 0 : _a3.documentElement;
}
function Ut(e2) {
  return Bt() ? e2 instanceof Node || e2 instanceof G(e2).Node : false;
}
function Wt(e2) {
  return Bt() ? e2 instanceof Element || e2 instanceof G(e2).Element : false;
}
function Gt(e2) {
  return Bt() ? e2 instanceof HTMLElement || e2 instanceof G(e2).HTMLElement : false;
}
function Kt(e2) {
  return !Bt() || typeof ShadowRoot > `u` ? false : e2 instanceof ShadowRoot || e2 instanceof G(e2).ShadowRoot;
}
function qt(e2) {
  let { overflow: t2, overflowX: n2, overflowY: r2, display: i2 } = an(e2);
  return /auto|scroll|overlay|hidden|clip/.test(t2 + r2 + n2) && i2 !== `inline` && i2 !== `contents`;
}
function Jt(e2) {
  return /^(table|td|th)$/.test(Vt(e2));
}
function Yt(e2) {
  try {
    if (e2.matches(`:popover-open`)) return true;
  } catch {
  }
  try {
    return e2.matches(`:modal`);
  } catch {
    return false;
  }
}
var Xt = /transform|translate|scale|rotate|perspective|filter/, Zt = /paint|layout|strict|content/, Qt = (e2) => !!e2 && e2 !== `none`, $t;
function en(e2) {
  let t2 = Wt(e2) ? an(e2) : e2;
  return Qt(t2.transform) || Qt(t2.translate) || Qt(t2.scale) || Qt(t2.rotate) || Qt(t2.perspective) || !nn() && (Qt(t2.backdropFilter) || Qt(t2.filter)) || Xt.test(t2.willChange || ``) || Zt.test(t2.contain || ``);
}
function tn(e2) {
  let t2 = sn(e2);
  for (; Gt(t2) && !rn(t2); ) {
    if (en(t2)) return t2;
    if (Yt(t2)) return null;
    t2 = sn(t2);
  }
  return null;
}
function nn() {
  return $t ?? ($t = typeof CSS < `u` && CSS.supports && CSS.supports(`-webkit-backdrop-filter`, `none`)), $t;
}
function rn(e2) {
  return /^(html|body|#document)$/.test(Vt(e2));
}
function an(e2) {
  return G(e2).getComputedStyle(e2);
}
function on(e2) {
  return Wt(e2) ? { scrollLeft: e2.scrollLeft, scrollTop: e2.scrollTop } : { scrollLeft: e2.scrollX, scrollTop: e2.scrollY };
}
function sn(e2) {
  if (Vt(e2) === `html`) return e2;
  let t2 = e2.assignedSlot || e2.parentNode || Kt(e2) && e2.host || Ht(e2);
  return Kt(t2) ? t2.host : t2;
}
function cn(e2) {
  let t2 = sn(e2);
  return rn(t2) ? (e2.ownerDocument || e2).body : Gt(t2) && qt(t2) ? t2 : cn(t2);
}
function ln(e2, t2, n2) {
  var _a3;
  t2 === void 0 && (t2 = []), n2 === void 0 && (n2 = true);
  let r2 = cn(e2), i2 = r2 === ((_a3 = e2.ownerDocument) == null ? void 0 : _a3.body), a2 = G(r2);
  if (i2) {
    let e3 = un(a2);
    return t2.concat(a2, a2.visualViewport || [], qt(r2) ? r2 : [], e3 && n2 ? ln(e3) : []);
  }
  return t2.concat(r2, ln(r2, [], n2));
}
function un(e2) {
  return e2.parent && Object.getPrototypeOf(e2.parent) ? e2.frameElement : null;
}
function dn(e2) {
  let t2 = an(e2), n2 = parseFloat(t2.width) || 0, r2 = parseFloat(t2.height) || 0, i2 = Gt(e2), a2 = i2 ? e2.offsetWidth : n2, o2 = i2 ? e2.offsetHeight : r2, s2 = et(n2) !== a2 || et(r2) !== o2;
  return s2 && (n2 = a2, r2 = o2), { width: n2, height: r2, $: s2 };
}
function fn(e2) {
  return Wt(e2) ? e2 : e2.contextElement;
}
function pn(e2) {
  let t2 = fn(e2);
  if (!Gt(t2)) return nt(1);
  let n2 = t2.getBoundingClientRect(), { width: r2, height: i2, $: a2 } = dn(t2), o2 = (a2 ? et(n2.width) : n2.width) / r2, s2 = (a2 ? et(n2.height) : n2.height) / i2;
  return (!o2 || !Number.isFinite(o2)) && (o2 = 1), (!s2 || !Number.isFinite(s2)) && (s2 = 1), { x: o2, y: s2 };
}
var mn = nt(0);
function hn(e2) {
  let t2 = G(e2);
  return !nn() || !t2.visualViewport ? mn : { x: t2.visualViewport.offsetLeft, y: t2.visualViewport.offsetTop };
}
function gn(e2, t2, n2) {
  return t2 === void 0 && (t2 = false), !!n2 && t2 && n2 === G(e2);
}
function _n(e2, t2, n2, r2) {
  t2 === void 0 && (t2 = false), n2 === void 0 && (n2 = false);
  let i2 = e2.getBoundingClientRect(), a2 = fn(e2), o2 = nt(1);
  t2 && (r2 ? Wt(r2) && (o2 = pn(r2)) : o2 = pn(e2));
  let s2 = gn(a2, n2, r2) ? hn(a2) : nt(0), c2 = (i2.left + s2.x) / o2.x, l2 = (i2.top + s2.y) / o2.y, u2 = i2.width / o2.x, d2 = i2.height / o2.y;
  if (a2 && r2) {
    let e3 = G(a2), t3 = Wt(r2) ? G(r2) : r2, n3 = e3, i3 = un(n3);
    for (; i3 && t3 !== n3; ) {
      let e4 = pn(i3), t4 = i3.getBoundingClientRect(), r3 = an(i3), a3 = t4.left + (i3.clientLeft + parseFloat(r3.paddingLeft)) * e4.x, o3 = t4.top + (i3.clientTop + parseFloat(r3.paddingTop)) * e4.y;
      c2 *= e4.x, l2 *= e4.y, u2 *= e4.x, d2 *= e4.y, c2 += a3, l2 += o3, n3 = G(i3), i3 = un(n3);
    }
  }
  return wt({ width: u2, height: d2, x: c2, y: l2 });
}
function vn(e2, t2) {
  let n2 = on(e2).scrollLeft;
  return t2 ? t2.left + n2 : _n(Ht(e2)).left + n2;
}
function yn(e2, t2) {
  let n2 = e2.getBoundingClientRect();
  return { x: n2.left + t2.scrollLeft - vn(e2, n2), y: n2.top + t2.scrollTop };
}
function bn(e2) {
  let { elements: t2, rect: n2, offsetParent: r2, strategy: i2 } = e2, a2 = i2 === `fixed`, o2 = Ht(r2), s2 = t2 ? Yt(t2.floating) : false;
  if (r2 === o2 || s2 && a2) return n2;
  let c2 = { scrollLeft: 0, scrollTop: 0 }, l2 = nt(1), u2 = nt(0), d2 = Gt(r2);
  if ((d2 || !a2) && ((Vt(r2) !== `body` || qt(o2)) && (c2 = on(r2)), d2)) {
    let e3 = _n(r2);
    l2 = pn(r2), u2.x = e3.x + r2.clientLeft, u2.y = e3.y + r2.clientTop;
  }
  let f2 = o2 && !d2 && !a2 ? yn(o2, c2) : nt(0);
  return { width: n2.width * l2.x, height: n2.height * l2.y, x: n2.x * l2.x - c2.scrollLeft * l2.x + u2.x + f2.x, y: n2.y * l2.y - c2.scrollTop * l2.y + u2.y + f2.y };
}
function xn(e2) {
  return e2.getClientRects ? Array.from(e2.getClientRects()) : [];
}
function Sn(e2) {
  let t2 = on(e2), n2 = e2.ownerDocument.body, r2 = $e(e2.scrollWidth, e2.clientWidth, n2.scrollWidth, n2.clientWidth), i2 = $e(e2.scrollHeight, e2.clientHeight, n2.scrollHeight, n2.clientHeight), a2 = -t2.scrollLeft + vn(e2), o2 = -t2.scrollTop;
  return an(n2).direction === `rtl` && (a2 += $e(e2.clientWidth, n2.clientWidth) - r2), { width: r2, height: i2, x: a2, y: o2 };
}
var Cn = 25;
function wn(e2, t2, n2) {
  n2 === void 0 && (n2 = `viewport`);
  let r2 = n2 === `layoutViewport`, i2 = G(e2), a2 = Ht(e2), o2 = i2.visualViewport, s2 = a2.clientWidth, c2 = a2.clientHeight, l2 = 0, u2 = 0;
  if (o2) {
    let e3 = !nn() || t2 === `fixed`;
    r2 ? e3 || (l2 = -o2.offsetLeft, u2 = -o2.offsetTop) : (s2 = o2.width, c2 = o2.height, e3 && (l2 = o2.offsetLeft, u2 = o2.offsetTop));
  }
  if (vn(a2) <= 0) {
    let e3 = a2.ownerDocument, t3 = e3.body, n3 = getComputedStyle(t3), r3 = e3.compatMode === `CSS1Compat` && parseFloat(n3.marginLeft) + parseFloat(n3.marginRight) || 0, i3 = Math.abs(a2.clientWidth - t3.clientWidth - r3), o3 = getComputedStyle(a2).scrollbarGutter === `stable both-edges` ? i3 / 2 : i3;
    o3 <= Cn && (s2 -= o3);
  }
  return { width: s2, height: c2, x: l2, y: u2 };
}
function Tn(e2, t2) {
  let n2 = _n(e2, true, t2 === `fixed`), r2 = n2.top + e2.clientTop, i2 = n2.left + e2.clientLeft, a2 = pn(e2);
  return { width: e2.clientWidth * a2.x, height: e2.clientHeight * a2.y, x: i2 * a2.x, y: r2 * a2.y };
}
function En(e2, t2, n2) {
  let r2;
  if (t2 === `viewport` || t2 === `layoutViewport`) r2 = wn(e2, n2, t2);
  else if (t2 === `document`) r2 = Sn(Ht(e2));
  else if (Wt(t2)) r2 = Tn(t2, n2);
  else {
    let n3 = hn(e2);
    r2 = { x: t2.x - n3.x, y: t2.y - n3.y, width: t2.width, height: t2.height };
  }
  return wt(r2);
}
function Dn(e2, t2) {
  let n2 = t2.get(e2);
  if (n2) return n2;
  let r2 = ln(e2, [], false).filter((e3) => Wt(e3) && Vt(e3) !== `body`), i2 = null, a2 = an(e2).position === `fixed`, o2 = a2 ? sn(e2) : e2;
  for (; Wt(o2) && !rn(o2); ) {
    let e3 = an(o2), t3 = en(o2), n3 = i2 ? i2.position : a2 ? `fixed` : ``;
    !t3 && (n3 === `fixed` || n3 === `absolute` && e3.position === `static`) ? r2 = r2.filter((e4) => e4 !== o2) : i2 = e3, o2 = sn(o2);
  }
  return t2.set(e2, r2), r2;
}
function On(e2) {
  let { element: t2, boundary: n2, rootBoundary: r2, strategy: i2 } = e2, a2 = [...n2 === `clippingAncestors` ? Yt(t2) ? [] : Dn(t2, this._c) : [].concat(n2), r2], o2 = En(t2, a2[0], i2), s2 = o2.top, c2 = o2.right, l2 = o2.bottom, u2 = o2.left;
  for (let e3 = 1; e3 < a2.length; e3++) {
    let n3 = En(t2, a2[e3], i2);
    s2 = $e(n3.top, s2), c2 = Qe(n3.right, c2), l2 = Qe(n3.bottom, l2), u2 = $e(n3.left, u2);
  }
  return { width: c2 - u2, height: l2 - s2, x: u2, y: s2 };
}
function kn(e2) {
  let { width: t2, height: n2 } = dn(e2);
  return { width: t2, height: n2 };
}
function An(e2, t2, n2) {
  let r2 = Gt(t2), i2 = Ht(t2), a2 = n2 === `fixed`, o2 = _n(e2, true, a2, t2), s2 = { scrollLeft: 0, scrollTop: 0 }, c2 = nt(0);
  if ((r2 || !a2) && ((Vt(t2) !== `body` || qt(i2)) && (s2 = on(t2)), r2)) {
    let e3 = _n(t2, true, a2, t2);
    c2.x = e3.x + t2.clientLeft, c2.y = e3.y + t2.clientTop;
  }
  !r2 && i2 && (c2.x = vn(i2));
  let l2 = i2 && !r2 && !a2 ? yn(i2, s2) : nt(0);
  return { x: o2.left + s2.scrollLeft - c2.x - l2.x, y: o2.top + s2.scrollTop - c2.y - l2.y, width: o2.width, height: o2.height };
}
function jn(e2) {
  return an(e2).position === `static`;
}
function Mn(e2, t2) {
  if (!Gt(e2) || an(e2).position === `fixed`) return null;
  if (t2) return t2(e2);
  let n2 = e2.offsetParent;
  return Ht(e2) === n2 && (n2 = n2.ownerDocument.body), n2;
}
function Nn(e2, t2) {
  let n2 = G(e2);
  if (Yt(e2)) return n2;
  if (!Gt(e2)) {
    let t3 = sn(e2);
    for (; t3 && !rn(t3); ) {
      if (Wt(t3) && !jn(t3)) return t3;
      t3 = sn(t3);
    }
    return n2;
  }
  let r2 = Mn(e2, t2);
  for (; r2 && Jt(r2) && jn(r2); ) r2 = Mn(r2, t2);
  return r2 && rn(r2) && jn(r2) && !en(r2) ? n2 : r2 || tn(e2) || n2;
}
var Pn = async function(e2) {
  let t2 = this.getOffsetParent || Nn, n2 = this.getDimensions, r2 = await n2(e2.floating);
  return { reference: An(e2.reference, await t2(e2.floating), e2.strategy), floating: { x: 0, y: 0, width: r2.width, height: r2.height } };
};
function Fn(e2) {
  return an(e2).direction === `rtl`;
}
var In = { convertOffsetParentRelativeRectToViewportRelativeRect: bn, getDocumentElement: Ht, getClippingRect: On, getOffsetParent: Nn, getElementRects: Pn, getClientRects: xn, getDimensions: kn, getScale: pn, isElement: Wt, isRTL: Fn };
function Ln(e2, t2) {
  return e2.x === t2.x && e2.y === t2.y && e2.width === t2.width && e2.height === t2.height;
}
function Rn(e2, t2, n2) {
  let r2 = null, i2, a2 = Ht(e2);
  function o2() {
    var e3;
    clearTimeout(i2), (e3 = r2) == null || e3.disconnect(), r2 = null;
  }
  function s2(n3, c3) {
    n3 === void 0 && (n3 = false), c3 === void 0 && (c3 = 1), o2();
    let l3 = e2.getBoundingClientRect(), { left: u2, top: d2, width: f2, height: p2 } = l3;
    if (n3 || t2(), !f2 || !p2) return;
    let m2 = tt(d2), h2 = tt(a2.clientWidth - (u2 + f2)), g2 = tt(a2.clientHeight - (d2 + p2)), _2 = tt(u2), v2 = { rootMargin: -m2 + `px ` + -h2 + `px ` + -g2 + `px ` + -_2 + `px`, threshold: $e(0, Qe(1, c3)) || 1 }, y2 = true;
    function b2(t3) {
      let n4 = t3[0].intersectionRatio;
      if (!Ln(l3, e2.getBoundingClientRect())) return s2();
      if (n4 !== c3) {
        if (!y2) return s2();
        n4 ? s2(false, n4) : i2 = setTimeout(() => {
          s2(false, 1e-7);
        }, 1e3);
      }
      y2 = false;
    }
    try {
      r2 = new IntersectionObserver(b2, { ...v2, root: a2.ownerDocument });
    } catch {
      r2 = new IntersectionObserver(b2, v2);
    }
    r2.observe(e2);
  }
  let c2 = G(e2), l2 = () => s2(n2);
  return c2.addEventListener(`resize`, l2), s2(true), () => {
    c2.removeEventListener(`resize`, l2), o2();
  };
}
function zn(e2, t2, n2, r2) {
  r2 === void 0 && (r2 = {});
  let { ancestorScroll: i2 = true, ancestorResize: a2 = true, elementResize: o2 = typeof ResizeObserver == `function`, layoutShift: s2 = typeof IntersectionObserver == `function`, animationFrame: c2 = false } = r2, l2 = fn(e2), u2 = i2 || a2 ? [...l2 ? ln(l2) : [], ...t2 ? ln(t2) : []] : [];
  u2.forEach((e3) => {
    i2 && e3.addEventListener(`scroll`, n2), a2 && e3.addEventListener(`resize`, n2);
  });
  let d2 = l2 && s2 ? Rn(l2, n2, a2) : null, f2 = -1, p2 = null;
  o2 && (p2 = new ResizeObserver((e3) => {
    let [r3] = e3;
    r3 && r3.target === l2 && p2 && t2 && (p2.unobserve(t2), cancelAnimationFrame(f2), f2 = requestAnimationFrame(() => {
      var e4;
      (e4 = p2) == null || e4.observe(t2);
    })), n2();
  }), l2 && !c2 && p2.observe(l2), t2 && p2.observe(t2));
  let m2, h2 = c2 ? _n(e2) : null;
  c2 && g2();
  function g2() {
    let t3 = _n(e2);
    h2 && !Ln(h2, t3) && n2(), h2 = t3, m2 = requestAnimationFrame(g2);
  }
  return n2(), () => {
    var e3;
    u2.forEach((e4) => {
      i2 && e4.removeEventListener(`scroll`, n2), a2 && e4.removeEventListener(`resize`, n2);
    }), d2 == null ? void 0 : d2(), (e3 = p2) == null || e3.disconnect(), p2 = null, c2 && cancelAnimationFrame(m2);
  };
}
var Bn = It, Vn = Lt, Hn = At, Un = zt, Wn = Nt, Gn = kt, Kn = Rt, qn = (e2, t2, n2) => {
  let r2 = /* @__PURE__ */ new Map(), i2 = n2 ?? {}, a2 = { ...In, ...i2.platform, _c: r2 };
  return Ot(e2, t2, { ...i2, platform: a2 });
}, Jn = typeof document < `u` ? o.useLayoutEffect : function() {
};
function Yn(e2, t2) {
  if (e2 === t2) return true;
  if (typeof e2 != typeof t2) return false;
  if (typeof e2 == `function` && e2.toString() === t2.toString()) return true;
  let n2, r2, i2;
  if (e2 && t2 && typeof e2 == `object`) {
    if (Array.isArray(e2)) {
      if (n2 = e2.length, n2 !== t2.length) return false;
      for (r2 = n2; r2-- !== 0; ) if (!Yn(e2[r2], t2[r2])) return false;
      return true;
    }
    if (i2 = Object.keys(e2), n2 = i2.length, n2 !== Object.keys(t2).length) return false;
    for (r2 = n2; r2-- !== 0; ) if (!{}.hasOwnProperty.call(t2, i2[r2])) return false;
    for (r2 = n2; r2-- !== 0; ) {
      let n3 = i2[r2];
      if (!(n3 === `_owner` && e2.$$typeof) && !Yn(e2[n3], t2[n3])) return false;
    }
    return true;
  }
  return e2 !== e2 && t2 !== t2;
}
function Xn(e2) {
  return typeof window > `u` ? 1 : (e2.ownerDocument.defaultView || window).devicePixelRatio || 1;
}
function Zn(e2, t2) {
  let n2 = Xn(e2);
  return Math.round(t2 * n2) / n2;
}
function Qn(e2) {
  let t2 = o.useRef(e2);
  return Jn(() => {
    t2.current = e2;
  }), t2;
}
function $n(e2) {
  e2 === void 0 && (e2 = {});
  let { placement: t2 = `bottom`, strategy: n2 = `absolute`, middleware: r2 = [], platform: i2, elements: { reference: a2, floating: s2 } = {}, transform: c2 = true, whileElementsMounted: l2, open: u2 } = e2, [d2, f2] = o.useState({ x: 0, y: 0, strategy: n2, placement: t2, middlewareData: {}, isPositioned: false }), [p2, m2] = o.useState(r2);
  Yn(p2, r2) || m2(r2);
  let [h2, g2] = o.useState(null), [_2, v2] = o.useState(null), y2 = o.useCallback((e3) => {
    e3 !== C2.current && (C2.current = e3, g2(e3));
  }, []), b2 = o.useCallback((e3) => {
    e3 !== w2.current && (w2.current = e3, v2(e3));
  }, []), x2 = a2 || h2, S2 = s2 || _2, C2 = o.useRef(null), w2 = o.useRef(null), T2 = o.useRef(d2), E2 = l2 != null, D2 = Qn(l2), k2 = Qn(i2), A2 = Qn(u2), j2 = o.useCallback(() => {
    if (!C2.current || !w2.current) return;
    let e3 = { placement: t2, strategy: n2, middleware: p2 };
    k2.current && (e3.platform = k2.current), qn(C2.current, w2.current, e3).then((e4) => {
      let t3 = { ...e4, isPositioned: A2.current !== false };
      M2.current && !Yn(T2.current, t3) && (T2.current = t3, O.flushSync(() => {
        f2(t3);
      }));
    });
  }, [p2, t2, n2, k2, A2]);
  Jn(() => {
    u2 === false && T2.current.isPositioned && (T2.current.isPositioned = false, f2((e3) => ({ ...e3, isPositioned: false })));
  }, [u2]);
  let M2 = o.useRef(false);
  Jn(() => (M2.current = true, () => {
    M2.current = false;
  }), []), Jn(() => {
    if (x2 && (C2.current = x2), S2 && (w2.current = S2), x2 && S2) {
      if (D2.current) return D2.current(x2, S2, j2);
      j2();
    }
  }, [x2, S2, j2, D2, E2]);
  let N2 = o.useMemo(() => ({ reference: C2, floating: w2, setReference: y2, setFloating: b2 }), [y2, b2]), P2 = o.useMemo(() => ({ reference: x2, floating: S2 }), [x2, S2]), F2 = o.useMemo(() => {
    let e3 = { position: n2, left: 0, top: 0 };
    if (!P2.floating) return e3;
    let t3 = Zn(P2.floating, d2.x), r3 = Zn(P2.floating, d2.y);
    return c2 ? { ...e3, transform: `translate(` + t3 + `px, ` + r3 + `px)`, ...Xn(P2.floating) >= 1.5 && { willChange: `transform` } } : { position: n2, left: t3, top: r3 };
  }, [n2, c2, P2.floating, d2.x, d2.y]);
  return o.useMemo(() => ({ ...d2, update: j2, refs: N2, elements: P2, floatingStyles: F2 }), [d2, j2, N2, P2, F2]);
}
var er = (e2) => {
  function t2(e3) {
    return {}.hasOwnProperty.call(e3, `current`);
  }
  return { name: `arrow`, options: e2, fn(n2) {
    let { element: r2, padding: i2 } = typeof e2 == `function` ? e2(n2) : e2;
    return r2 && t2(r2) ? r2.current == null ? {} : Gn({ element: r2.current, padding: i2 }).fn(n2) : r2 ? Gn({ element: r2, padding: i2 }).fn(n2) : {};
  } };
}, tr = (e2, t2) => {
  let n2 = Bn(e2);
  return { name: n2.name, fn: n2.fn, options: [e2, t2] };
}, nr = (e2, t2) => {
  let n2 = Vn(e2);
  return { name: n2.name, fn: n2.fn, options: [e2, t2] };
}, rr = (e2, t2) => ({ fn: Kn(e2).fn, options: [e2, t2] }), ir = (e2, t2) => {
  let n2 = Hn(e2);
  return { name: n2.name, fn: n2.fn, options: [e2, t2] };
}, ar = (e2, t2) => {
  let n2 = Un(e2);
  return { name: n2.name, fn: n2.fn, options: [e2, t2] };
}, or = (e2, t2) => {
  let n2 = Wn(e2);
  return { name: n2.name, fn: n2.fn, options: [e2, t2] };
}, sr = (e2, t2) => {
  let n2 = er(e2);
  return { name: n2.name, fn: n2.fn, options: [e2, t2] };
}, cr = Object.defineProperty, lr = (e2, t2) => cr(e2, `name`, { value: t2, configurable: true });
function ur(e2) {
  let [t2, n2] = o.useState(void 0);
  return U(() => {
    if (e2) {
      n2({ width: e2.offsetWidth, height: e2.offsetHeight });
      let t3 = new ResizeObserver((t4) => {
        if (!Array.isArray(t4) || !t4.length) return;
        let r2 = t4[0], i2, a2;
        if (`borderBoxSize` in r2) {
          let e3 = r2.borderBoxSize, t5 = Array.isArray(e3) ? e3[0] : e3;
          i2 = t5.inlineSize, a2 = t5.blockSize;
        } else i2 = e2.offsetWidth, a2 = e2.offsetHeight;
        n2({ width: i2, height: a2 });
      });
      return t3.observe(e2, { box: `border-box` }), () => t3.unobserve(e2);
    }
    n2(void 0);
  }, [e2]), t2;
}
lr(ur, `useSize`);
var dr = Object.defineProperty, fr = (e2, t2) => dr(e2, `name`, { value: t2, configurable: true }), pr = `Popper`, [mr, hr] = E(pr), [gr, _r] = mr(pr), vr = fr((e2) => {
  let { __scopePopper: t2, children: n2 } = e2, [r2, i2] = o.useState(null), [a2, s2] = o.useState(void 0);
  return (0, S.jsx)(gr, { scope: t2, anchor: r2, onAnchorChange: i2, placementState: a2, setPlacementState: s2, children: n2 });
}, `Popper`), yr = `PopperAnchor`, br = o.forwardRef(fr(function(e2, t2) {
  let { __scopePopper: n2, virtualRef: r2, ...i2 } = e2, a2 = _r(yr, n2), s2 = o.useRef(null), c2 = a2.onAnchorChange, l2 = y(t2, o.useCallback((e3) => {
    s2.current = e3, e3 && c2(e3);
  }, [c2])), u2 = o.useRef(null);
  o.useEffect(() => {
    if (!r2) return;
    let e3 = u2.current;
    u2.current = r2.current, e3 !== u2.current && c2(u2.current);
  });
  let d2 = a2.placementState && Dr(a2.placementState), f2 = d2 == null ? void 0 : d2[0], p2 = d2 == null ? void 0 : d2[1];
  return r2 ? null : (0, S.jsx)(z.div, { "data-radix-popper-side": f2, "data-radix-popper-align": p2, ...i2, ref: l2 });
}, `PopperAnchor`)), xr = `PopperContent`, [Sr, Cr] = mr(xr), wr = o.forwardRef(fr(function(e2, t2) {
  var _a3, _b, _c2, _d2, _e3, _f2, _g;
  let { __scopePopper: n2, side: r2 = `bottom`, sideOffset: i2 = 0, align: a2 = `center`, alignOffset: s2 = 0, arrowPadding: c2 = 0, avoidCollisions: l2 = true, collisionBoundary: u2 = [], collisionPadding: d2 = 0, sticky: f2 = `partial`, hideWhenDetached: p2 = false, updatePositionStrategy: m2 = `optimized`, onPlaced: h2, ...g2 } = e2, _2 = _r(xr, n2), [v2, b2] = o.useState(null), x2 = y(t2, b2), [C2, w2] = o.useState(null), T2 = ur(C2), E2 = (T2 == null ? void 0 : T2.width) ?? 0, D2 = (T2 == null ? void 0 : T2.height) ?? 0, O2 = r2 + (a2 === `center` ? `` : `-` + a2), k2 = typeof d2 == `number` ? d2 : { top: 0, right: 0, bottom: 0, left: 0, ...d2 }, A2 = Array.isArray(u2) ? u2 : [u2], j2 = A2.length > 0, M2 = { padding: k2, boundary: A2.filter(Tr), altBoundary: j2 }, { refs: N2, floatingStyles: P2, placement: F2, isPositioned: I2, middlewareData: L2 } = $n({ strategy: `fixed`, placement: O2, whileElementsMounted: fr((...e3) => zn(...e3, { animationFrame: m2 === `always` }), `whileElementsMounted`), elements: { reference: _2.anchor }, middleware: [tr({ mainAxis: i2 + D2, alignmentAxis: s2 }), l2 && nr({ mainAxis: true, crossAxis: false, limiter: f2 === `partial` ? rr() : void 0, ...M2 }), l2 && ir({ ...M2 }), ar({ ...M2, apply: fr(({ elements: e3, rects: t3, availableWidth: n3, availableHeight: r3 }) => {
    let { width: i3, height: a3 } = t3.reference, o2 = e3.floating.style;
    o2.setProperty(`--radix-popper-available-width`, `${n3}px`), o2.setProperty(`--radix-popper-available-height`, `${r3}px`), o2.setProperty(`--radix-popper-anchor-width`, `${i3}px`), o2.setProperty(`--radix-popper-anchor-height`, `${a3}px`);
  }, `apply`) }), C2 && sr({ element: C2, padding: c2 }), Er({ arrowWidth: E2, arrowHeight: D2 }), p2 && or({ strategy: `referenceHidden`, ...M2, boundary: j2 ? M2.boundary : void 0 })] }), R2 = _2.setPlacementState;
  U(() => (R2(F2), () => {
    R2(void 0);
  }), [F2, R2]);
  let [ee2, te2] = Dr(F2), ne2 = B(h2);
  U(() => {
    I2 && (ne2 == null ? void 0 : ne2());
  }, [I2, ne2]);
  let re2 = (_a3 = L2.arrow) == null ? void 0 : _a3.x, ie2 = (_b = L2.arrow) == null ? void 0 : _b.y, ae2 = ((_c2 = L2.arrow) == null ? void 0 : _c2.centerOffset) !== 0, [oe2, se2] = o.useState();
  return U(() => {
    v2 && se2(window.getComputedStyle(v2).zIndex);
  }, [v2]), (0, S.jsx)(`div`, { ref: N2.setFloating, "data-radix-popper-content-wrapper": ``, style: { ...P2, transform: I2 ? P2.transform : `translate(0, -200%)`, minWidth: `max-content`, zIndex: oe2, "--radix-popper-transform-origin": [(_d2 = L2.transformOrigin) == null ? void 0 : _d2.x, (_e3 = L2.transformOrigin) == null ? void 0 : _e3.y].join(` `), ...((_f2 = L2.hide) == null ? void 0 : _f2.referenceHidden) && { visibility: `hidden`, pointerEvents: `none` } }, dir: e2.dir, children: (0, S.jsx)(Sr, { scope: n2, placedSide: ee2, placedAlign: te2, onArrowChange: w2, arrowX: re2, arrowY: ie2, shouldHideArrow: ae2, children: (0, S.jsx)(z.div, { "data-side": ee2, "data-align": te2, ...g2, ref: x2, style: { ...g2.style, animation: I2 ? (_g = g2.style) == null ? void 0 : _g.animation : `none` } }) }) });
}, `PopperContent`));
function Tr(e2) {
  return e2 !== null;
}
fr(Tr, `isNotNull`);
var Er = fr((e2) => ({ name: `transformOrigin`, options: e2, fn(t2) {
  var _a3, _b, _c2;
  let { placement: n2, rects: r2, middlewareData: i2 } = t2, a2 = ((_a3 = i2.arrow) == null ? void 0 : _a3.centerOffset) !== 0, o2 = a2 ? 0 : e2.arrowWidth, s2 = a2 ? 0 : e2.arrowHeight, [c2, l2] = Dr(n2), u2 = { start: `0%`, center: `50%`, end: `100%` }[l2], d2 = (((_b = i2.arrow) == null ? void 0 : _b.x) ?? 0) + o2 / 2, f2 = (((_c2 = i2.arrow) == null ? void 0 : _c2.y) ?? 0) + s2 / 2, p2 = ``, m2 = ``;
  return c2 === `bottom` ? (p2 = a2 ? u2 : `${d2}px`, m2 = `${-s2}px`) : c2 === `top` ? (p2 = a2 ? u2 : `${d2}px`, m2 = `${r2.floating.height + s2}px`) : c2 === `right` ? (p2 = `${-s2}px`, m2 = a2 ? u2 : `${f2}px`) : c2 === `left` && (p2 = `${r2.floating.width + s2}px`, m2 = a2 ? u2 : `${f2}px`), { data: { x: p2, y: m2 } };
} }), `transformOrigin`);
function Dr(e2) {
  let [t2, n2 = `center`] = e2.split(`-`);
  return [t2, n2];
}
fr(Dr, `getSideAndAlignFromPlacement`);
var Or = vr, kr = br, Ar = wr, jr = Object.defineProperty, Mr = o.forwardRef(((e2, t2) => jr(e2, `name`, { value: t2, configurable: true }))(function(e2, t2) {
  var _a3;
  let { container: n2, ...r2 } = e2, [i2, a2] = o.useState(false);
  U(() => a2(true), []);
  let s2 = n2 || i2 && ((_a3 = globalThis == null ? void 0 : globalThis.document) == null ? void 0 : _a3.body);
  return s2 ? O.createPortal((0, S.jsx)(z.div, { ...r2, ref: t2 }), s2) : null;
}, `Portal`)), Nr = Object.defineProperty, Pr = (e2, t2) => Nr(e2, `name`, { value: t2, configurable: true });
function Fr(e2, t2) {
  return o.useReducer((e3, n2) => t2[e3][n2] ?? e3, e2);
}
Pr(Fr, `useStateMachine`);
var Ir = Pr((e2) => {
  let { present: t2, children: n2 } = e2, r2 = Lr(t2), i2 = typeof n2 == `function` ? n2({ present: r2.isPresent }) : o.Children.only(n2), a2 = zr(r2.ref, Vr(i2));
  return typeof n2 == `function` || r2.isPresent ? o.cloneElement(i2, { ref: a2 }) : null;
}, `Presence`);
function Lr(e2) {
  let [t2, n2] = o.useState(), r2 = o.useRef(null), i2 = o.useRef(e2), a2 = o.useRef(`none`), s2 = o.useRef(void 0), [c2, l2] = Fr(e2 ? `mounted` : `unmounted`, { mounted: { UNMOUNT: `unmounted`, ANIMATION_OUT: `unmountSuspended` }, unmountSuspended: { MOUNT: `mounted`, ANIMATION_END: `unmounted` }, unmounted: { MOUNT: `mounted` } });
  return o.useEffect(() => {
    c2 === `mounted` ? (a2.current = s2.current ?? Br(r2.current), s2.current = void 0) : a2.current = `none`;
  }, [c2]), U(() => {
    let t3 = r2.current, n3 = i2.current;
    if (n3 !== e2) {
      let r3 = a2.current, o2 = Br(t3);
      e2 ? (s2.current = o2, l2(`MOUNT`)) : o2 === `none` || (t3 == null ? void 0 : t3.display) === `none` ? l2(`UNMOUNT`) : l2(n3 && r3 !== o2 ? `ANIMATION_OUT` : `UNMOUNT`), i2.current = e2;
    }
  }, [e2, l2]), U(() => {
    if (t2) {
      let e3, n3 = t2.ownerDocument.defaultView ?? window, o2 = Pr((a3) => {
        let o3 = Br(r2.current).includes(CSS.escape(a3.animationName));
        if (a3.target === t2 && o3 && (l2(`ANIMATION_END`), !i2.current)) {
          let r3 = t2.style.animationFillMode;
          t2.style.animationFillMode = `forwards`, e3 = n3.setTimeout(() => {
            t2.style.animationFillMode === `forwards` && (t2.style.animationFillMode = r3);
          });
        }
      }, `handleAnimationEnd`), s3 = Pr((e4) => {
        e4.target === t2 && (a2.current = Br(r2.current));
      }, `handleAnimationStart`);
      return t2.addEventListener(`animationstart`, s3), t2.addEventListener(`animationcancel`, o2), t2.addEventListener(`animationend`, o2), () => {
        n3.clearTimeout(e3), t2.removeEventListener(`animationstart`, s3), t2.removeEventListener(`animationcancel`, o2), t2.removeEventListener(`animationend`, o2);
      };
    }
    l2(`ANIMATION_END`);
  }, [t2, l2]), { isPresent: [`mounted`, `unmountSuspended`].includes(c2), ref: o.useCallback((e3) => {
    if (e3) {
      let t3 = getComputedStyle(e3);
      r2.current = t3, s2.current = Br(t3);
    } else r2.current = null;
    n2(e3);
  }, []) };
}
Pr(Lr, `usePresence`);
function Rr(e2, t2) {
  if (typeof e2 == `function`) return e2(t2);
  e2 != null && (e2.current = t2);
}
Pr(Rr, `setRef`);
function zr(...e2) {
  let t2 = o.useRef(e2);
  return t2.current = e2, o.useCallback((e3) => {
    let n2 = t2.current, r2 = false, i2 = n2.map((t3) => {
      let n3 = Rr(t3, e3);
      return !r2 && typeof n3 == `function` && (r2 = true), n3;
    });
    if (r2) return () => {
      for (let e4 = 0; e4 < i2.length; e4++) {
        let t3 = i2[e4];
        typeof t3 == `function` ? t3() : Rr(n2[e4], null);
      }
    };
  }, []);
}
Pr(zr, `useStableComposedRefs`);
function Br(e2) {
  return (e2 == null ? void 0 : e2.animationName) || `none`;
}
Pr(Br, `getAnimationName`);
function Vr(e2) {
  var _a3, _b;
  let t2 = (_a3 = Object.getOwnPropertyDescriptor(e2.props, `ref`)) == null ? void 0 : _a3.get, n2 = t2 && `isReactWarning` in t2 && t2.isReactWarning;
  return n2 ? e2.ref : (t2 = (_b = Object.getOwnPropertyDescriptor(e2, `ref`)) == null ? void 0 : _b.get, n2 = t2 && `isReactWarning` in t2 && t2.isReactWarning, n2 ? e2.props.ref : e2.props.ref || e2.ref);
}
Pr(Vr, `getElementRef`);
var Hr = Object.defineProperty, Ur = (e2, t2) => Hr(e2, `name`, { value: t2, configurable: true }), Wr = o.useEffectEvent, Gr = o.useInsertionEffect;
function Kr(e2) {
  if (typeof Wr == `function`) return Wr(e2);
  let t2 = o.useRef(() => {
    throw Error(`Cannot call an event handler while rendering.`);
  });
  return typeof Gr == `function` ? Gr(() => {
    t2.current = e2;
  }) : U(() => {
    t2.current = e2;
  }), o.useMemo(() => (...e3) => {
    var _a3;
    return (_a3 = t2.current) == null ? void 0 : _a3.call(t2, ...e3);
  }, []);
}
Ur(Kr, `useEffectEvent`);
var qr = Object.defineProperty, Jr = (e2, t2) => qr(e2, `name`, { value: t2, configurable: true }), Yr = o.useInsertionEffect || U;
function K({ prop: e2, defaultProp: t2, onChange: n2 = Jr(() => {
}, `onChange`), caller: r2 }) {
  let [i2, a2, s2] = Xr({ defaultProp: t2, onChange: n2 }), c2 = e2 !== void 0;
  return [c2 ? e2 : i2, o.useCallback((t3) => {
    var _a3;
    if (c2) {
      let n3 = Zr(t3) ? t3(e2) : t3;
      n3 !== e2 && ((_a3 = s2.current) == null ? void 0 : _a3.call(s2, n3));
    } else a2(t3);
  }, [c2, e2, a2, s2])];
}
Jr(K, `useControllableState`);
function Xr({ defaultProp: e2, onChange: t2 }) {
  let [n2, r2] = o.useState(e2), i2 = o.useRef(n2), a2 = o.useRef(t2);
  return Yr(() => {
    a2.current = t2;
  }, [t2]), o.useEffect(() => {
    var _a3;
    i2.current !== n2 && ((_a3 = a2.current) == null ? void 0 : _a3.call(a2, n2), i2.current = n2);
  }, [n2, i2]), [n2, r2, a2];
}
Jr(Xr, `useUncontrolledState`);
function Zr(e2) {
  return typeof e2 == `function`;
}
Jr(Zr, `isFunction`);
var Qr = Symbol(`RADIX:SYNC_STATE`);
function $r(e2, t2, n2, r2) {
  let { prop: i2, defaultProp: a2, onChange: s2, caller: c2 } = t2, l2 = i2 !== void 0, u2 = Kr(s2), d2 = [{ ...n2, state: a2 }];
  r2 && d2.push(r2);
  let [f2, p2] = o.useReducer((t3, n3) => {
    if (n3.type === Qr) return { ...t3, state: n3.state };
    let r3 = e2(t3, n3);
    return l2 && !Object.is(r3.state, t3.state) && u2(r3.state), r3;
  }, ...d2), m2 = f2.state, h2 = o.useRef(m2);
  o.useEffect(() => {
    h2.current !== m2 && (h2.current = m2, l2 || u2(m2));
  }, [m2, h2, l2]);
  let g2 = o.useMemo(() => i2 === void 0 ? f2 : { ...f2, state: i2 }, [f2, i2]);
  return o.useEffect(() => {
    l2 && !Object.is(i2, f2.state) && p2({ type: Qr, state: i2 });
  }, [i2, f2.state, l2]), [g2, p2];
}
Jr($r, `useControllableStateReducer`);
var ei = function(e2) {
  return typeof document > `u` ? null : (Array.isArray(e2) ? e2[0] : e2).ownerDocument.body;
}, ti = /* @__PURE__ */ new WeakMap(), ni = /* @__PURE__ */ new WeakMap(), ri = {}, ii = 0, ai = function(e2) {
  return e2 && (e2.host || ai(e2.parentNode));
}, oi = function(e2, t2) {
  return t2.map(function(t3) {
    if (e2.contains(t3)) return t3;
    var n2 = ai(t3);
    return n2 && e2.contains(n2) ? n2 : (console.error(`aria-hidden`, t3, `in not contained inside`, e2, `. Doing nothing`), null);
  }).filter(function(e3) {
    return !!e3;
  });
}, si = function(e2, t2, n2, r2) {
  var i2 = oi(t2, Array.isArray(e2) ? e2 : [e2]);
  ri[n2] || (ri[n2] = /* @__PURE__ */ new WeakMap());
  var a2 = ri[n2], o2 = [], s2 = /* @__PURE__ */ new Set(), c2 = new Set(i2), l2 = function(e3) {
    e3 && !s2.has(e3) && (s2.add(e3), l2(e3.parentNode));
  };
  i2.forEach(l2);
  var u2 = function(e3) {
    e3 && !c2.has(e3) && Array.prototype.forEach.call(e3.children, function(e4) {
      if (s2.has(e4)) u2(e4);
      else try {
        var t3 = e4.getAttribute(r2), i3 = t3 !== null && t3 !== `false`, c3 = (ti.get(e4) || 0) + 1, l3 = (a2.get(e4) || 0) + 1;
        ti.set(e4, c3), a2.set(e4, l3), o2.push(e4), c3 === 1 && i3 && ni.set(e4, true), l3 === 1 && e4.setAttribute(n2, `true`), i3 || e4.setAttribute(r2, `true`);
      } catch (t4) {
        console.error(`aria-hidden: cannot operate on `, e4, t4);
      }
    });
  };
  return u2(t2), s2.clear(), ii++, function() {
    o2.forEach(function(e3) {
      var t3 = ti.get(e3) - 1, i3 = a2.get(e3) - 1;
      ti.set(e3, t3), a2.set(e3, i3), t3 || (ni.has(e3) || e3.removeAttribute(r2), ni.delete(e3)), i3 || e3.removeAttribute(n2);
    }), ii--, ii || (ti = /* @__PURE__ */ new WeakMap(), ti = /* @__PURE__ */ new WeakMap(), ni = /* @__PURE__ */ new WeakMap(), ri = {});
  };
}, ci = function(e2, t2, n2) {
  n2 === void 0 && (n2 = `data-aria-hidden`);
  var r2 = Array.from(Array.isArray(e2) ? e2 : [e2]), i2 = t2 || ei(e2);
  return i2 ? (r2.push.apply(r2, Array.from(i2.querySelectorAll(`[aria-live], script`))), si(r2, i2, n2, `aria-hidden`)) : function() {
    return null;
  };
}, li = function(e2, t2) {
  return li = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(e3, t3) {
    e3.__proto__ = t3;
  } || function(e3, t3) {
    for (var n2 in t3) Object.prototype.hasOwnProperty.call(t3, n2) && (e3[n2] = t3[n2]);
  }, li(e2, t2);
};
function ui(e2, t2) {
  if (typeof t2 != `function` && t2 !== null) throw TypeError(`Class extends value ` + String(t2) + ` is not a constructor or null`);
  li(e2, t2);
  function n2() {
    this.constructor = e2;
  }
  e2.prototype = t2 === null ? Object.create(t2) : (n2.prototype = t2.prototype, new n2());
}
var q = function() {
  return q = Object.assign || function(e2) {
    for (var t2, n2 = 1, r2 = arguments.length; n2 < r2; n2++) for (var i2 in t2 = arguments[n2], t2) Object.prototype.hasOwnProperty.call(t2, i2) && (e2[i2] = t2[i2]);
    return e2;
  }, q.apply(this, arguments);
};
function di(e2, t2) {
  var n2 = {};
  for (var r2 in e2) Object.prototype.hasOwnProperty.call(e2, r2) && t2.indexOf(r2) < 0 && (n2[r2] = e2[r2]);
  if (e2 != null && typeof Object.getOwnPropertySymbols == `function`) for (var i2 = 0, r2 = Object.getOwnPropertySymbols(e2); i2 < r2.length; i2++) t2.indexOf(r2[i2]) < 0 && Object.prototype.propertyIsEnumerable.call(e2, r2[i2]) && (n2[r2[i2]] = e2[r2[i2]]);
  return n2;
}
function fi(e2, t2, n2, r2) {
  function i2(e3) {
    return e3 instanceof n2 ? e3 : new n2(function(t3) {
      t3(e3);
    });
  }
  return new (n2 || (n2 = Promise))(function(n3, a2) {
    function o2(e3) {
      try {
        c2(r2.next(e3));
      } catch (e4) {
        a2(e4);
      }
    }
    function s2(e3) {
      try {
        c2(r2.throw(e3));
      } catch (e4) {
        a2(e4);
      }
    }
    function c2(e3) {
      e3.done ? n3(e3.value) : i2(e3.value).then(o2, s2);
    }
    c2((r2 = r2.apply(e2, t2 || [])).next());
  });
}
function pi(e2, t2) {
  var n2 = { label: 0, sent: function() {
    if (a2[0] & 1) throw a2[1];
    return a2[1];
  }, trys: [], ops: [] }, r2, i2, a2, o2 = Object.create((typeof Iterator == `function` ? Iterator : Object).prototype);
  return o2.next = s2(0), o2.throw = s2(1), o2.return = s2(2), typeof Symbol == `function` && (o2[Symbol.iterator] = function() {
    return this;
  }), o2;
  function s2(e3) {
    return function(t3) {
      return c2([e3, t3]);
    };
  }
  function c2(s3) {
    if (r2) throw TypeError(`Generator is already executing.`);
    for (; o2 && (o2 = 0, s3[0] && (n2 = 0)), n2; ) try {
      if (r2 = 1, i2 && (a2 = s3[0] & 2 ? i2.return : s3[0] ? i2.throw || ((a2 = i2.return) && a2.call(i2), 0) : i2.next) && !(a2 = a2.call(i2, s3[1])).done) return a2;
      switch (i2 = 0, a2 && (s3 = [s3[0] & 2, a2.value]), s3[0]) {
        case 0:
        case 1:
          a2 = s3;
          break;
        case 4:
          return n2.label++, { value: s3[1], done: false };
        case 5:
          n2.label++, i2 = s3[1], s3 = [0];
          continue;
        case 7:
          s3 = n2.ops.pop(), n2.trys.pop();
          continue;
        default:
          if (a2 = n2.trys, !(a2 = a2.length > 0 && a2[a2.length - 1]) && (s3[0] === 6 || s3[0] === 2)) {
            n2 = 0;
            continue;
          }
          if (s3[0] === 3 && (!a2 || s3[1] > a2[0] && s3[1] < a2[3])) {
            n2.label = s3[1];
            break;
          }
          if (s3[0] === 6 && n2.label < a2[1]) {
            n2.label = a2[1], a2 = s3;
            break;
          }
          if (a2 && n2.label < a2[2]) {
            n2.label = a2[2], n2.ops.push(s3);
            break;
          }
          a2[2] && n2.ops.pop(), n2.trys.pop();
          continue;
      }
      s3 = t2.call(e2, n2);
    } catch (e3) {
      s3 = [6, e3], i2 = 0;
    } finally {
      r2 = a2 = 0;
    }
    if (s3[0] & 5) throw s3[1];
    return { value: s3[0] ? s3[1] : void 0, done: true };
  }
}
function mi(e2, t2, n2) {
  if (n2 || arguments.length === 2) for (var r2 = 0, i2 = t2.length, a2; r2 < i2; r2++) (a2 || !(r2 in t2)) && (a2 || (a2 = Array.prototype.slice.call(t2, 0, r2)), a2[r2] = t2[r2]);
  return e2.concat(a2 || Array.prototype.slice.call(t2));
}
var hi = `right-scroll-bar-position`, gi = `width-before-scroll-bar`, _i = `with-scroll-bars-hidden`, vi = `--removed-body-scroll-bar-size`;
function yi(e2, t2) {
  return typeof e2 == `function` ? e2(t2) : e2 && (e2.current = t2), e2;
}
function bi(e2, t2) {
  var n2 = (0, o.useState)(function() {
    return { value: e2, callback: t2, facade: { get current() {
      return n2.value;
    }, set current(e3) {
      var t3 = n2.value;
      t3 !== e3 && (n2.value = e3, n2.callback(e3, t3));
    } } };
  })[0];
  return n2.callback = t2, n2.facade;
}
var xi = typeof window < `u` ? o.useLayoutEffect : o.useEffect, Si = /* @__PURE__ */ new WeakMap();
function Ci(e2, t2) {
  var n2 = bi(t2 || null, function(t3) {
    return e2.forEach(function(e3) {
      return yi(e3, t3);
    });
  });
  return xi(function() {
    var t3 = Si.get(n2);
    if (t3) {
      var r2 = new Set(t3), i2 = new Set(e2), a2 = n2.current;
      r2.forEach(function(e3) {
        i2.has(e3) || yi(e3, null);
      }), i2.forEach(function(e3) {
        r2.has(e3) || yi(e3, a2);
      });
    }
    Si.set(n2, e2);
  }, [e2]), n2;
}
function wi(e2) {
  return e2;
}
function Ti(e2, t2) {
  t2 === void 0 && (t2 = wi);
  var n2 = [], r2 = false;
  return { read: function() {
    if (r2) throw Error("Sidecar: could not `read` from an `assigned` medium. `read` could be used only with `useMedium`.");
    return n2.length ? n2[n2.length - 1] : e2;
  }, useMedium: function(e3) {
    var i2 = t2(e3, r2);
    return n2.push(i2), function() {
      n2 = n2.filter(function(e4) {
        return e4 !== i2;
      });
    };
  }, assignSyncMedium: function(e3) {
    for (r2 = true; n2.length; ) {
      var t3 = n2;
      n2 = [], t3.forEach(e3);
    }
    n2 = { push: function(t4) {
      return e3(t4);
    }, filter: function() {
      return n2;
    } };
  }, assignMedium: function(e3) {
    r2 = true;
    var t3 = [];
    if (n2.length) {
      var i2 = n2;
      n2 = [], i2.forEach(e3), t3 = n2;
    }
    var a2 = function() {
      var n3 = t3;
      t3 = [], n3.forEach(e3);
    }, o2 = function() {
      return Promise.resolve().then(a2);
    };
    o2(), n2 = { push: function(e4) {
      t3.push(e4), o2();
    }, filter: function(e4) {
      return t3 = t3.filter(e4), n2;
    } };
  } };
}
function Ei(e2) {
  e2 === void 0 && (e2 = {});
  var t2 = Ti(null);
  return t2.options = q({ async: true, ssr: false }, e2), t2;
}
var Di = function(e2) {
  var t2 = e2.sideCar, n2 = di(e2, [`sideCar`]);
  if (!t2) throw Error("Sidecar: please provide `sideCar` property to import the right car");
  var r2 = t2.read();
  if (!r2) throw Error(`Sidecar medium not found`);
  return o.createElement(r2, q({}, n2));
};
Di.isSideCarExport = true;
function Oi(e2, t2) {
  return e2.useMedium(t2), Di;
}
var ki = Ei(), Ai = function() {
}, ji = o.forwardRef(function(e2, t2) {
  var n2 = o.useRef(null), r2 = o.useState({ onScrollCapture: Ai, onWheelCapture: Ai, onTouchMoveCapture: Ai }), i2 = r2[0], a2 = r2[1], s2 = e2.forwardProps, c2 = e2.children, l2 = e2.className, u2 = e2.removeScrollBar, d2 = e2.enabled, f2 = e2.shards, p2 = e2.sideCar, m2 = e2.noRelative, h2 = e2.noIsolation, g2 = e2.inert, _2 = e2.allowPinchZoom, v2 = e2.as, y2 = v2 === void 0 ? `div` : v2, b2 = e2.gapMode, x2 = di(e2, [`forwardProps`, `children`, `className`, `removeScrollBar`, `enabled`, `shards`, `sideCar`, `noRelative`, `noIsolation`, `inert`, `allowPinchZoom`, `as`, `gapMode`]), S2 = p2, C2 = Ci([n2, t2]), w2 = q(q({}, x2), i2);
  return o.createElement(o.Fragment, null, d2 && o.createElement(S2, { sideCar: ki, removeScrollBar: u2, shards: f2, noRelative: m2, noIsolation: h2, inert: g2, setCallbacks: a2, allowPinchZoom: !!_2, lockRef: n2, gapMode: b2 }), s2 ? o.cloneElement(o.Children.only(c2), q(q({}, w2), { ref: C2 })) : o.createElement(y2, q({}, w2, { className: l2, ref: C2 }), c2));
});
ji.defaultProps = { enabled: true, removeScrollBar: true, inert: false }, ji.classNames = { fullWidth: gi, zeroRight: hi };
var Mi = function() {
  if (typeof __webpack_nonce__ < `u`) return __webpack_nonce__;
};
function Ni() {
  if (!document) return null;
  var e2 = document.createElement(`style`);
  e2.type = `text/css`;
  var t2 = Mi();
  return t2 && e2.setAttribute(`nonce`, t2), e2;
}
function Pi(e2, t2) {
  e2.styleSheet ? e2.styleSheet.cssText = t2 : e2.appendChild(document.createTextNode(t2));
}
function Fi(e2) {
  (document.head || document.getElementsByTagName(`head`)[0]).appendChild(e2);
}
var Ii = function() {
  var e2 = 0, t2 = null;
  return { add: function(n2) {
    e2 == 0 && (t2 = Ni()) && (Pi(t2, n2), Fi(t2)), e2++;
  }, remove: function() {
    e2--, !e2 && t2 && (t2.parentNode && t2.parentNode.removeChild(t2), t2 = null);
  } };
}, Li = function() {
  var e2 = Ii();
  return function(t2, n2) {
    o.useEffect(function() {
      return e2.add(t2), function() {
        e2.remove();
      };
    }, [t2 && n2]);
  };
}, Ri = function() {
  var e2 = Li();
  return function(t2) {
    var n2 = t2.styles, r2 = t2.dynamic;
    return e2(n2, r2), null;
  };
}, zi = { left: 0, top: 0, right: 0, gap: 0 }, Bi = function(e2) {
  return parseInt(e2 || ``, 10) || 0;
}, Vi = function(e2) {
  var t2 = window.getComputedStyle(document.body), n2 = t2[e2 === `padding` ? `paddingLeft` : `marginLeft`], r2 = t2[e2 === `padding` ? `paddingTop` : `marginTop`], i2 = t2[e2 === `padding` ? `paddingRight` : `marginRight`];
  return [Bi(n2), Bi(r2), Bi(i2)];
}, Hi = function(e2) {
  if (e2 === void 0 && (e2 = `margin`), typeof window > `u`) return zi;
  var t2 = Vi(e2), n2 = document.documentElement.clientWidth, r2 = window.innerWidth;
  return { left: t2[0], top: t2[1], right: t2[2], gap: Math.max(0, r2 - n2 + t2[2] - t2[0]) };
}, Ui = Ri(), Wi = `data-scroll-locked`, Gi = function(e2, t2, n2, r2) {
  var i2 = e2.left, a2 = e2.top, o2 = e2.right, s2 = e2.gap;
  return n2 === void 0 && (n2 = `margin`), `
  .${_i} {
   overflow: hidden ${r2};
   padding-right: ${s2}px ${r2};
  }
  body[${Wi}] {
    overflow: hidden ${r2};
    overscroll-behavior: contain;
    ${[t2 && `position: relative ${r2};`, n2 === `margin` && `
    padding-left: ${i2}px;
    padding-top: ${a2}px;
    padding-right: ${o2}px;
    margin-left:0;
    margin-top:0;
    margin-right: ${s2}px ${r2};
    `, n2 === `padding` && `padding-right: ${s2}px ${r2};`].filter(Boolean).join(``)}
  }
  
  .${hi} {
    right: ${s2}px ${r2};
  }
  
  .${gi} {
    margin-right: ${s2}px ${r2};
  }
  
  .${hi} .${hi} {
    right: 0 ${r2};
  }
  
  .${gi} .${gi} {
    margin-right: 0 ${r2};
  }
  
  body[${Wi}] {
    ${vi}: ${s2}px;
  }
`;
}, Ki = function() {
  var e2 = parseInt(document.body.getAttribute(`data-scroll-locked`) || `0`, 10);
  return isFinite(e2) ? e2 : 0;
}, qi = function() {
  o.useEffect(function() {
    return document.body.setAttribute(Wi, (Ki() + 1).toString()), function() {
      var e2 = Ki() - 1;
      e2 <= 0 ? document.body.removeAttribute(Wi) : document.body.setAttribute(Wi, e2.toString());
    };
  }, []);
}, Ji = function(e2) {
  var t2 = e2.noRelative, n2 = e2.noImportant, r2 = e2.gapMode, i2 = r2 === void 0 ? `margin` : r2;
  qi();
  var a2 = o.useMemo(function() {
    return Hi(i2);
  }, [i2]);
  return o.createElement(Ui, { styles: Gi(a2, !t2, i2, n2 ? `` : `!important`) });
}, Yi = false;
if (typeof window < `u`) try {
  var Xi = Object.defineProperty({}, "passive", { get: function() {
    return Yi = true, true;
  } });
  window.addEventListener(`test`, Xi, Xi), window.removeEventListener(`test`, Xi, Xi);
} catch {
  Yi = false;
}
var Zi = Yi ? { passive: false } : false, Qi = function(e2) {
  return e2.tagName === `TEXTAREA`;
}, $i = function(e2, t2) {
  if (!(e2 instanceof Element)) return false;
  var n2 = window.getComputedStyle(e2);
  return n2[t2] !== `hidden` && !(n2.overflowY === n2.overflowX && !Qi(e2) && n2[t2] === `visible`);
}, ea = function(e2) {
  return $i(e2, `overflowY`);
}, ta = function(e2) {
  return $i(e2, `overflowX`);
}, na = function(e2, t2) {
  var n2 = t2.ownerDocument, r2 = t2;
  do {
    if (typeof ShadowRoot < `u` && r2 instanceof ShadowRoot && (r2 = r2.host), aa(e2, r2)) {
      var i2 = oa(e2, r2);
      if (i2[1] > i2[2]) return true;
    }
    r2 = r2.parentNode;
  } while (r2 && r2 !== n2.body);
  return false;
}, ra = function(e2) {
  return [e2.scrollTop, e2.scrollHeight, e2.clientHeight];
}, ia = function(e2) {
  return [e2.scrollLeft, e2.scrollWidth, e2.clientWidth];
}, aa = function(e2, t2) {
  return e2 === `v` ? ea(t2) : ta(t2);
}, oa = function(e2, t2) {
  return e2 === `v` ? ra(t2) : ia(t2);
}, sa = function(e2, t2) {
  return e2 === `h` && t2 === `rtl` ? -1 : 1;
}, ca = function(e2, t2, n2, r2, i2) {
  var a2 = sa(e2, window.getComputedStyle(t2).direction), o2 = a2 * r2, s2 = n2.target, c2 = t2.contains(s2), l2 = false, u2 = o2 > 0, d2 = 0, f2 = 0;
  do {
    if (!s2) break;
    var p2 = oa(e2, s2), m2 = p2[0], h2 = p2[1] - p2[2] - a2 * m2;
    (m2 || h2) && aa(e2, s2) && (d2 += h2, f2 += m2);
    var g2 = s2.parentNode;
    s2 = g2 && g2.nodeType === Node.DOCUMENT_FRAGMENT_NODE ? g2.host : g2;
  } while (!c2 && s2 !== document.body || c2 && (t2.contains(s2) || t2 === s2));
  return (u2 && (i2 && Math.abs(d2) < 1 || !i2 && o2 > d2) || !u2 && (i2 && Math.abs(f2) < 1 || !i2 && -o2 > f2)) && (l2 = true), l2;
}, la = function(e2) {
  return `changedTouches` in e2 ? [e2.changedTouches[0].clientX, e2.changedTouches[0].clientY] : [0, 0];
}, ua = function(e2) {
  return [e2.deltaX, e2.deltaY];
}, da = function(e2) {
  return e2 && `current` in e2 ? e2.current : e2;
}, fa = function(e2, t2) {
  return e2[0] === t2[0] && e2[1] === t2[1];
}, pa = function(e2) {
  return `
  .block-interactivity-${e2} {pointer-events: none;}
  .allow-interactivity-${e2} {pointer-events: all;}
`;
}, ma = 0, ha = [];
function ga(e2) {
  var t2 = o.useRef([]), n2 = o.useRef([0, 0]), r2 = o.useRef(), i2 = o.useState(ma++)[0], a2 = o.useState(Ri)[0], s2 = o.useRef(e2);
  o.useEffect(function() {
    s2.current = e2;
  }, [e2]), o.useEffect(function() {
    if (e2.inert) {
      document.body.classList.add(`block-interactivity-${i2}`);
      var t3 = mi([e2.lockRef.current], (e2.shards || []).map(da), true).filter(Boolean);
      return t3.forEach(function(e3) {
        return e3.classList.add(`allow-interactivity-${i2}`);
      }), function() {
        document.body.classList.remove(`block-interactivity-${i2}`), t3.forEach(function(e3) {
          return e3.classList.remove(`allow-interactivity-${i2}`);
        });
      };
    }
  }, [e2.inert, e2.lockRef.current, e2.shards]);
  var c2 = o.useCallback(function(e3, t3) {
    if (`touches` in e3 && e3.touches.length === 2 || e3.type === `wheel` && e3.ctrlKey) return !s2.current.allowPinchZoom;
    var i3 = la(e3), a3 = n2.current, o2 = `deltaX` in e3 ? e3.deltaX : a3[0] - i3[0], c3 = `deltaY` in e3 ? e3.deltaY : a3[1] - i3[1], l3, u3 = e3.target, d3 = Math.abs(o2) > Math.abs(c3) ? `h` : `v`;
    if (`touches` in e3 && d3 === `h` && u3.type === `range`) return false;
    var f3 = window.getSelection(), p3 = f3 && f3.anchorNode;
    if (p3 && (p3 === u3 || p3.contains(u3))) return false;
    var m3 = na(d3, u3);
    if (!m3) return true;
    if (m3 ? l3 = d3 : (l3 = d3 === `v` ? `h` : `v`, m3 = na(d3, u3)), !m3) return false;
    if (!r2.current && `changedTouches` in e3 && (o2 || c3) && (r2.current = l3), !l3) return true;
    var h3 = r2.current || l3;
    return ca(h3, t3, e3, h3 === `h` ? o2 : c3, true);
  }, []), l2 = o.useCallback(function(e3) {
    var n3 = e3;
    if (ha.length && ha[ha.length - 1] === a2) {
      var r3 = `deltaY` in n3 ? ua(n3) : la(n3), i3 = t2.current.filter(function(e4) {
        return e4.name === n3.type && (e4.target === n3.target || n3.target === e4.shadowParent) && fa(e4.delta, r3);
      })[0];
      if (i3 && i3.should) {
        n3.cancelable && n3.preventDefault();
        return;
      }
      if (!i3) {
        var o2 = (s2.current.shards || []).map(da).filter(Boolean).filter(function(e4) {
          return e4.contains(n3.target);
        });
        (o2.length > 0 ? c2(n3, o2[0]) : !s2.current.noIsolation) && n3.cancelable && n3.preventDefault();
      }
    }
  }, []), u2 = o.useCallback(function(e3, n3, r3, i3) {
    var a3 = { name: e3, delta: n3, target: r3, should: i3, shadowParent: _a(r3) };
    t2.current.push(a3), setTimeout(function() {
      t2.current = t2.current.filter(function(e4) {
        return e4 !== a3;
      });
    }, 1);
  }, []), d2 = o.useCallback(function(e3) {
    n2.current = la(e3), r2.current = void 0;
  }, []), f2 = o.useCallback(function(t3) {
    u2(t3.type, ua(t3), t3.target, c2(t3, e2.lockRef.current));
  }, []), p2 = o.useCallback(function(t3) {
    u2(t3.type, la(t3), t3.target, c2(t3, e2.lockRef.current));
  }, []);
  o.useEffect(function() {
    return ha.push(a2), e2.setCallbacks({ onScrollCapture: f2, onWheelCapture: f2, onTouchMoveCapture: p2 }), document.addEventListener(`wheel`, l2, Zi), document.addEventListener(`touchmove`, l2, Zi), document.addEventListener(`touchstart`, d2, Zi), function() {
      ha = ha.filter(function(e3) {
        return e3 !== a2;
      }), document.removeEventListener(`wheel`, l2, Zi), document.removeEventListener(`touchmove`, l2, Zi), document.removeEventListener(`touchstart`, d2, Zi);
    };
  }, []);
  var m2 = e2.removeScrollBar, h2 = e2.inert;
  return o.createElement(o.Fragment, null, h2 ? o.createElement(a2, { styles: pa(i2) }) : null, m2 ? o.createElement(Ji, { noRelative: e2.noRelative, gapMode: e2.gapMode }) : null);
}
function _a(e2) {
  for (var t2 = null; e2 !== null; ) e2 instanceof ShadowRoot && (t2 = e2.host, e2 = e2.host), e2 = e2.parentNode;
  return t2;
}
var va = Oi(ki, ga), ya = o.forwardRef(function(e2, t2) {
  return o.createElement(ji, q({}, e2, { ref: t2, sideCar: va }));
});
ya.classNames = ji.classNames;
var ba = Object.defineProperty, xa = (e2, t2) => ba(e2, `name`, { value: t2, configurable: true }), Sa = `Popover`, [Ca, wa] = E(Sa, [hr]), Ta = hr(), [Ea, Da] = Ca(Sa), Oa = xa((e2) => {
  let { __scopePopover: t2, children: n2, open: r2, defaultOpen: i2, onOpenChange: a2, modal: s2 = false } = e2, c2 = Ta(t2), l2 = o.useRef(null), [u2, d2] = o.useState(false), [f2, p2] = K({ prop: r2, defaultProp: i2 ?? false, onChange: a2, caller: Sa });
  return (0, S.jsx)(Or, { ...c2, children: (0, S.jsx)(Ea, { scope: t2, contentId: W(), triggerRef: l2, open: f2, onOpenChange: p2, onOpenToggle: o.useCallback(() => p2((e3) => !e3), [p2]), hasCustomAnchor: u2, onCustomAnchorAdd: o.useCallback(() => d2(true), []), onCustomAnchorRemove: o.useCallback(() => d2(false), []), modal: s2, children: n2 }) });
}, `Popover`), ka = `PopoverTrigger`, Aa = o.forwardRef(xa(function(e2, t2) {
  let { __scopePopover: n2, ...r2 } = e2, i2 = Da(ka, n2), a2 = Ta(n2), o2 = y(t2, i2.triggerRef), s2 = (0, S.jsx)(z.button, { type: `button`, "aria-haspopup": `dialog`, "aria-expanded": i2.open, "aria-controls": i2.open ? i2.contentId : void 0, "data-state": Va(i2.open), ...r2, ref: o2, onClick: u(e2.onClick, i2.onOpenToggle) });
  return i2.hasCustomAnchor ? s2 : (0, S.jsx)(kr, { asChild: true, ...a2, children: s2 });
}, `PopoverTrigger`)), ja = `PopoverPortal`, [Ma, Na] = Ca(ja, { forceMount: void 0 }), Pa = xa((e2) => {
  let { __scopePopover: t2, forceMount: n2, children: r2, container: i2 } = e2, a2 = Da(ja, t2);
  return (0, S.jsx)(Ma, { scope: t2, forceMount: n2, children: (0, S.jsx)(Ir, { present: n2 || a2.open, children: (0, S.jsx)(Mr, { asChild: true, container: i2, children: r2 }) }) });
}, `PopoverPortal`), Fa = `PopoverContent`, Ia = o.forwardRef(xa(function(e2, t2) {
  let n2 = Na(Fa, e2.__scopePopover), { forceMount: r2 = n2.forceMount, ...i2 } = e2, a2 = Da(Fa, e2.__scopePopover);
  return (0, S.jsx)(Ir, { present: r2 || a2.open, children: a2.modal ? (0, S.jsx)(Ra, { ...i2, ref: t2 }) : (0, S.jsx)(za, { ...i2, ref: t2 }) });
}, `PopoverContent`)), La = j(`PopoverContent.RemoveScroll`), Ra = o.forwardRef(xa(function(e2, t2) {
  let n2 = Da(Fa, e2.__scopePopover), r2 = o.useRef(null), i2 = y(t2, r2), a2 = o.useRef(false);
  return o.useEffect(() => {
    let e3 = r2.current;
    if (e3) return ci(e3);
  }, []), (0, S.jsx)(ya, { as: La, allowPinchZoom: true, children: (0, S.jsx)(Ba, { ...e2, ref: i2, trapFocus: n2.open, disableOutsidePointerEvents: true, onCloseAutoFocus: u(e2.onCloseAutoFocus, (e3) => {
    var _a3;
    e3.preventDefault(), a2.current || ((_a3 = n2.triggerRef.current) == null ? void 0 : _a3.focus());
  }), onPointerDownOutside: u(e2.onPointerDownOutside, (e3) => {
    let t3 = e3.detail.originalEvent, n3 = t3.button === 0 && t3.ctrlKey === true, r3 = t3.button === 2 || n3;
    a2.current = r3;
  }, { checkForDefaultPrevented: false }), onFocusOutside: u(e2.onFocusOutside, (e3) => e3.preventDefault(), { checkForDefaultPrevented: false }) }) });
}, `PopoverContentModal`)), za = o.forwardRef(xa(function(e2, t2) {
  let n2 = Da(Fa, e2.__scopePopover), r2 = o.useRef(false), i2 = o.useRef(false);
  return (0, S.jsx)(Ba, { ...e2, ref: t2, trapFocus: false, disableOutsidePointerEvents: false, onCloseAutoFocus: (t3) => {
    var _a3, _b;
    (_a3 = e2.onCloseAutoFocus) == null ? void 0 : _a3.call(e2, t3), t3.defaultPrevented || (r2.current || ((_b = n2.triggerRef.current) == null ? void 0 : _b.focus()), t3.preventDefault()), r2.current = false, i2.current = false;
  }, onInteractOutside: (t3) => {
    var _a3, _b;
    (_a3 = e2.onInteractOutside) == null ? void 0 : _a3.call(e2, t3), t3.defaultPrevented || (r2.current = true, t3.detail.originalEvent.type === `pointerdown` && (i2.current = true));
    let a2 = t3.target;
    ((_b = n2.triggerRef.current) == null ? void 0 : _b.contains(a2)) && t3.preventDefault(), t3.detail.originalEvent.type === `focusin` && i2.current && t3.preventDefault();
  } });
}, `PopoverContentNonModal`)), Ba = o.forwardRef(xa(function(e2, t2) {
  let { __scopePopover: n2, trapFocus: r2, onOpenAutoFocus: i2, onCloseAutoFocus: a2, disableOutsidePointerEvents: o2, onEscapeKeyDown: s2, onPointerDownOutside: c2, onFocusOutside: l2, onInteractOutside: u2, ...d2 } = e2, f2 = Da(Fa, n2), p2 = Ta(n2);
  return ke(), (0, S.jsx)(Fe, { asChild: true, loop: true, trapped: r2, onMountAutoFocus: i2, onUnmountAutoFocus: a2, children: (0, S.jsx)(_e, { asChild: true, disableOutsidePointerEvents: o2, onInteractOutside: u2, onEscapeKeyDown: s2, onPointerDownOutside: c2, onFocusOutside: l2, onDismiss: () => f2.onOpenChange(false), deferPointerDownOutside: true, children: (0, S.jsx)(Ar, { "data-state": Va(f2.open), role: `dialog`, id: f2.contentId, ...p2, ...d2, ref: t2, style: { ...d2.style, "--radix-popover-content-transform-origin": `var(--radix-popper-transform-origin)`, "--radix-popover-content-available-width": `var(--radix-popper-available-width)`, "--radix-popover-content-available-height": `var(--radix-popper-available-height)`, "--radix-popover-trigger-width": `var(--radix-popper-anchor-width)`, "--radix-popover-trigger-height": `var(--radix-popper-anchor-height)` } }) }) });
}, `PopoverContentImpl`));
function Va(e2) {
  return e2 ? `open` : `closed`;
}
xa(Va, `getState`);
var Ha = Oa, Ua = Aa, Wa = Pa, Ga = Ia, Ka = Object.defineProperty, J = (e2, t2) => Ka(e2, `name`, { value: t2, configurable: true }), qa = `Dialog`, [Ja, Ya] = E(qa), [Xa, Y] = Ja(qa), Za = J((e2) => {
  let { __scopeDialog: t2, children: n2, open: r2, defaultOpen: i2, onOpenChange: a2, modal: s2 = true } = e2, c2 = o.useRef(null), l2 = o.useRef(null), [u2, d2] = K({ prop: r2, defaultProp: i2 ?? false, onChange: a2, caller: qa }), [f2, p2] = o.useState(0), [m2, h2] = o.useState(0);
  return (0, S.jsx)(Xa, { scope: t2, triggerRef: c2, contentRef: l2, contentId: W(), titleId: W(), descriptionId: W(), titlePresent: f2 > 0, descriptionPresent: m2 > 0, setTitleCount: p2, setDescriptionCount: h2, open: u2, onOpenChange: d2, onOpenToggle: o.useCallback(() => d2((e3) => !e3), [d2]), modal: s2, children: n2 });
}, `Dialog`), Qa = `DialogTrigger`, $a = o.forwardRef(J(function(e2, t2) {
  let { __scopeDialog: n2, ...r2 } = e2, i2 = Y(Qa, n2), a2 = y(t2, i2.triggerRef);
  return (0, S.jsx)(z.button, { type: `button`, "aria-haspopup": `dialog`, "aria-expanded": i2.open, "aria-controls": i2.open ? i2.contentId : void 0, "data-state": bo(i2.open), ...r2, ref: a2, onClick: u(e2.onClick, i2.onOpenToggle) });
}, `DialogTrigger`)), eo = `DialogPortal`, [to, no] = Ja(eo, { forceMount: void 0 }), ro = J((e2) => {
  let { __scopeDialog: t2, forceMount: n2, children: r2, container: i2 } = e2, a2 = Y(eo, t2);
  return (0, S.jsx)(to, { scope: t2, forceMount: n2, children: o.Children.map(r2, (e3) => (0, S.jsx)(Ir, { present: n2 || a2.open, children: (0, S.jsx)(Mr, { asChild: true, container: i2, children: e3 }) })) });
}, `DialogPortal`), io = `DialogOverlay`, ao = o.forwardRef(J(function(e2, t2) {
  let n2 = no(io, e2.__scopeDialog), { forceMount: r2 = n2.forceMount, ...i2 } = e2, a2 = Y(io, e2.__scopeDialog);
  return a2.modal ? (0, S.jsx)(Ir, { present: r2 || a2.open, children: (0, S.jsx)(so, { ...i2, ref: t2 }) }) : null;
}, `DialogOverlay`)), oo = j(`DialogOverlay.RemoveScroll`), so = o.forwardRef(J(function(e2, t2) {
  let { __scopeDialog: n2, ...r2 } = e2, i2 = Y(io, n2), a2 = y(t2, ve());
  return (0, S.jsx)(ya, { as: oo, allowPinchZoom: true, shards: [i2.contentRef], children: (0, S.jsx)(z.div, { "data-state": bo(i2.open), ...r2, ref: a2, style: { pointerEvents: `auto`, ...r2.style } }) });
}, `DialogOverlayImpl`)), co = `DialogContent`, lo = o.forwardRef(J(function(e2, t2) {
  let n2 = no(co, e2.__scopeDialog), { forceMount: r2 = n2.forceMount, ...i2 } = e2, a2 = Y(co, e2.__scopeDialog);
  return (0, S.jsx)(Ir, { present: r2 || a2.open, children: a2.modal ? (0, S.jsx)(uo, { ...i2, ref: t2 }) : (0, S.jsx)(fo, { ...i2, ref: t2 }) });
}, `DialogContent`)), uo = o.forwardRef(J(function(e2, t2) {
  let n2 = Y(co, e2.__scopeDialog), r2 = o.useRef(null), i2 = y(t2, n2.contentRef, r2);
  return o.useEffect(() => {
    let e3 = r2.current;
    if (e3) return ci(e3);
  }, []), (0, S.jsx)(po, { ...e2, ref: i2, trapFocus: n2.open, disableOutsidePointerEvents: n2.open, onCloseAutoFocus: u(e2.onCloseAutoFocus, (e3) => {
    var _a3;
    e3.preventDefault(), (_a3 = n2.triggerRef.current) == null ? void 0 : _a3.focus();
  }), onPointerDownOutside: u(e2.onPointerDownOutside, (e3) => {
    let t3 = e3.detail.originalEvent, n3 = t3.button === 0 && t3.ctrlKey === true;
    (t3.button === 2 || n3) && e3.preventDefault();
  }), onFocusOutside: u(e2.onFocusOutside, (e3) => e3.preventDefault()) });
}, `DialogContentModal`)), fo = o.forwardRef(J(function(e2, t2) {
  let n2 = Y(co, e2.__scopeDialog), r2 = o.useRef(false), i2 = o.useRef(false);
  return (0, S.jsx)(po, { ...e2, ref: t2, trapFocus: false, disableOutsidePointerEvents: false, onCloseAutoFocus: (t3) => {
    var _a3, _b;
    (_a3 = e2.onCloseAutoFocus) == null ? void 0 : _a3.call(e2, t3), t3.defaultPrevented || (r2.current || ((_b = n2.triggerRef.current) == null ? void 0 : _b.focus()), t3.preventDefault()), r2.current = false, i2.current = false;
  }, onInteractOutside: (t3) => {
    var _a3, _b;
    (_a3 = e2.onInteractOutside) == null ? void 0 : _a3.call(e2, t3), t3.defaultPrevented || (r2.current = true, t3.detail.originalEvent.type === `pointerdown` && (i2.current = true));
    let a2 = t3.target;
    ((_b = n2.triggerRef.current) == null ? void 0 : _b.contains(a2)) && t3.preventDefault(), t3.detail.originalEvent.type === `focusin` && i2.current && t3.preventDefault();
  } });
}, `DialogContentNonModal`)), po = o.forwardRef(J(function(e2, t2) {
  let { __scopeDialog: n2, trapFocus: r2, onOpenAutoFocus: i2, onCloseAutoFocus: a2, ...o2 } = e2, s2 = Y(co, n2);
  return ke(), (0, S.jsx)(S.Fragment, { children: (0, S.jsx)(Fe, { asChild: true, loop: true, trapped: r2, onMountAutoFocus: i2, onUnmountAutoFocus: a2, children: (0, S.jsx)(_e, { role: `dialog`, id: s2.contentId, "aria-describedby": s2.descriptionPresent ? s2.descriptionId : void 0, "aria-labelledby": s2.titlePresent ? s2.titleId : void 0, "data-state": bo(s2.open), ...o2, ref: t2, deferPointerDownOutside: true, onDismiss: () => s2.onOpenChange(false) }) }) });
}, `DialogContentImpl`)), mo = `DialogTitle`, ho = o.forwardRef(J(function(e2, t2) {
  let { __scopeDialog: n2, ...r2 } = e2, i2 = Y(mo, n2), { setTitleCount: a2 } = i2;
  return U(() => (a2((e3) => e3 + 1), () => a2((e3) => e3 - 1)), [a2]), (0, S.jsx)(z.h2, { id: i2.titleId, ...r2, ref: t2 });
}, `DialogTitle`)), go = `DialogDescription`, _o = o.forwardRef(J(function(e2, t2) {
  let { __scopeDialog: n2, ...r2 } = e2, i2 = Y(go, n2), { setDescriptionCount: a2 } = i2;
  return U(() => (a2((e3) => e3 + 1), () => a2((e3) => e3 - 1)), [a2]), (0, S.jsx)(z.p, { id: i2.descriptionId, ...r2, ref: t2 });
}, `DialogDescription`)), vo = `DialogClose`, yo = o.forwardRef(J(function(e2, t2) {
  let { __scopeDialog: n2, ...r2 } = e2, i2 = Y(vo, n2);
  return (0, S.jsx)(z.button, { type: `button`, ...r2, ref: t2, onClick: u(e2.onClick, () => i2.onOpenChange(false)) });
}, `DialogClose`));
function bo(e2) {
  return e2 ? `open` : `closed`;
}
J(bo, `getState`);
var xo = Object.defineProperty, So = o.forwardRef(((e2, t2) => xo(e2, `name`, { value: t2, configurable: true }))(function(e2, t2) {
  return (0, S.jsx)(z.label, { ...e2, ref: t2, onMouseDown: (t3) => {
    var _a3;
    t3.target.closest(`button, input, select, textarea`) || ((_a3 = e2.onMouseDown) == null ? void 0 : _a3.call(e2, t3), !t3.defaultPrevented && t3.detail > 1 && t3.preventDefault());
  } });
}, `Label`)), Co = Object.defineProperty, wo = (e2, t2) => Co(e2, `name`, { value: t2, configurable: true });
function To(e2, [t2, n2]) {
  return Math.min(n2, Math.max(t2, e2));
}
wo(To, `clamp`);
var Eo = Object.defineProperty, X = (e2, t2) => Eo(e2, `name`, { value: t2, configurable: true });
function Do(e2) {
  let t2 = e2 + `CollectionProvider`, [n2, r2] = E(t2), [i2, a2] = n2(t2, { collectionRef: { current: null }, itemMap: /* @__PURE__ */ new Map() }), s2 = X((e3) => {
    let { scope: t3, children: n3 } = e3, r3 = o.useRef(null), a3 = o.useRef(/* @__PURE__ */ new Map()).current;
    return (0, S.jsx)(i2, { scope: t3, itemMap: a3, collectionRef: r3, children: n3 });
  }, `CollectionProvider`);
  s2.displayName = t2;
  let c2 = e2 + `CollectionSlot`, l2 = j(c2), u2 = o.forwardRef((e3, t3) => {
    let { scope: n3, children: r3 } = e3, i3 = y(t3, a2(c2, n3).collectionRef);
    return (0, S.jsx)(l2, { ref: i3, children: r3 });
  });
  u2.displayName = c2;
  let d2 = e2 + `CollectionItemSlot`, f2 = `data-radix-collection-item`, p2 = j(d2), m2 = o.forwardRef((e3, t3) => {
    let { scope: n3, children: r3, ...i3 } = e3, s3 = o.useRef(null), c3 = y(t3, s3), l3 = a2(d2, n3);
    return o.useEffect(() => (l3.itemMap.set(s3, { ref: s3, ...i3 }), () => void l3.itemMap.delete(s3))), (0, S.jsx)(p2, { [f2]: ``, ref: c3, children: r3 });
  });
  m2.displayName = d2;
  function h2(t3) {
    let n3 = a2(e2 + `CollectionConsumer`, t3);
    return o.useCallback(() => {
      let e3 = n3.collectionRef.current;
      if (!e3) return [];
      let t4 = Array.from(e3.querySelectorAll(`[${f2}]`));
      return Array.from(n3.itemMap.values()).sort((e4, n4) => t4.indexOf(e4.ref.current) - t4.indexOf(n4.ref.current));
    }, [n3.collectionRef, n3.itemMap]);
  }
  return X(h2, `useCollection`), [{ Provider: s2, Slot: u2, ItemSlot: m2 }, h2, r2];
}
X(Do, `createCollection`);
var Oo = /* @__PURE__ */ new WeakMap(), ko = (_a2 = class extends Map {
  constructor(e2) {
    super(e2);
    __privateAdd(this, _e2);
    __privateSet(this, _e2, [...super.keys()]), Oo.set(this, true);
  }
  set(e2, t2) {
    return Oo.get(this) && (this.has(e2) ? __privateGet(this, _e2)[__privateGet(this, _e2).indexOf(e2)] = e2 : __privateGet(this, _e2).push(e2)), super.set(e2, t2), this;
  }
  insert(e2, t2, n2) {
    let r2 = this.has(t2), i2 = __privateGet(this, _e2).length, a2 = Mo(e2), o2 = a2 >= 0 ? a2 : i2 + a2, s2 = o2 < 0 || o2 >= i2 ? -1 : o2;
    if (s2 === this.size || r2 && s2 === this.size - 1 || s2 === -1) return this.set(t2, n2), this;
    let c2 = this.size + +!r2;
    a2 < 0 && o2++;
    let l2 = [...__privateGet(this, _e2)], u2, d2 = false;
    for (let e3 = o2; e3 < c2; e3++) if (o2 === e3) {
      let i3 = l2[e3];
      l2[e3] === t2 && (i3 = l2[e3 + 1]), r2 && this.delete(t2), u2 = this.get(i3), this.set(t2, n2);
    } else {
      !d2 && l2[e3 - 1] === t2 && (d2 = true);
      let n3 = l2[d2 ? e3 : e3 - 1], r3 = u2;
      u2 = this.get(n3), this.delete(n3), this.set(n3, r3);
    }
    return this;
  }
  with(t2, n2, r2) {
    let i2 = new _a2(this);
    return i2.insert(t2, n2, r2), i2;
  }
  before(e2) {
    let t2 = __privateGet(this, _e2).indexOf(e2) - 1;
    if (!(t2 < 0)) return this.entryAt(t2);
  }
  setBefore(e2, t2, n2) {
    let r2 = __privateGet(this, _e2).indexOf(e2);
    return r2 === -1 ? this : this.insert(r2, t2, n2);
  }
  after(e2) {
    let t2 = __privateGet(this, _e2).indexOf(e2);
    if (t2 = t2 === -1 || t2 === this.size - 1 ? -1 : t2 + 1, t2 !== -1) return this.entryAt(t2);
  }
  setAfter(e2, t2, n2) {
    let r2 = __privateGet(this, _e2).indexOf(e2);
    return r2 === -1 ? this : this.insert(r2 + 1, t2, n2);
  }
  first() {
    return this.entryAt(0);
  }
  last() {
    return this.entryAt(-1);
  }
  clear() {
    return __privateSet(this, _e2, []), super.clear();
  }
  delete(e2) {
    let t2 = super.delete(e2);
    return t2 && __privateGet(this, _e2).splice(__privateGet(this, _e2).indexOf(e2), 1), t2;
  }
  deleteAt(e2) {
    let t2 = this.keyAt(e2);
    return t2 !== void 0 && this.delete(t2);
  }
  at(e2) {
    let t2 = Ao(__privateGet(this, _e2), e2);
    if (t2 !== void 0) return this.get(t2);
  }
  entryAt(e2) {
    let t2 = Ao(__privateGet(this, _e2), e2);
    if (t2 !== void 0) return [t2, this.get(t2)];
  }
  indexOf(e2) {
    return __privateGet(this, _e2).indexOf(e2);
  }
  keyAt(e2) {
    return Ao(__privateGet(this, _e2), e2);
  }
  from(e2, t2) {
    let n2 = this.indexOf(e2);
    if (n2 === -1) return;
    let r2 = n2 + t2;
    return r2 < 0 && (r2 = 0), r2 >= this.size && (r2 = this.size - 1), this.at(r2);
  }
  keyFrom(e2, t2) {
    let n2 = this.indexOf(e2);
    if (n2 === -1) return;
    let r2 = n2 + t2;
    return r2 < 0 && (r2 = 0), r2 >= this.size && (r2 = this.size - 1), this.keyAt(r2);
  }
  find(e2, t2) {
    let n2 = 0;
    for (let r2 of this) {
      if (Reflect.apply(e2, t2, [r2, n2, this])) return r2;
      n2++;
    }
  }
  findIndex(e2, t2) {
    let n2 = 0;
    for (let r2 of this) {
      if (Reflect.apply(e2, t2, [r2, n2, this])) return n2;
      n2++;
    }
    return -1;
  }
  filter(t2, n2) {
    let r2 = [], i2 = 0;
    for (let e2 of this) Reflect.apply(t2, n2, [e2, i2, this]) && r2.push(e2), i2++;
    return new _a2(r2);
  }
  map(t2, n2) {
    let r2 = [], i2 = 0;
    for (let e2 of this) r2.push([e2[0], Reflect.apply(t2, n2, [e2, i2, this])]), i2++;
    return new _a2(r2);
  }
  reduce(...e2) {
    let [t2, n2] = e2, r2 = 0, i2 = n2 ?? this.at(0);
    for (let n3 of this) i2 = r2 === 0 && e2.length === 1 ? n3 : Reflect.apply(t2, this, [i2, n3, r2, this]), r2++;
    return i2;
  }
  reduceRight(...e2) {
    let [t2, n2] = e2, r2 = n2 ?? this.at(-1);
    for (let n3 = this.size - 1; n3 >= 0; n3--) {
      let i2 = this.at(n3);
      r2 = n3 === this.size - 1 && e2.length === 1 ? i2 : Reflect.apply(t2, this, [r2, i2, n3, this]);
    }
    return r2;
  }
  toSorted(t2) {
    let n2 = [...this.entries()].sort(t2);
    return new _a2(n2);
  }
  toReversed() {
    let t2 = new _a2();
    for (let e2 = this.size - 1; e2 >= 0; e2--) {
      let n2 = this.keyAt(e2), r2 = this.get(n2);
      t2.set(n2, r2);
    }
    return t2;
  }
  toSpliced(...t2) {
    let n2 = [...this.entries()];
    return n2.splice(...t2), new _a2(n2);
  }
  slice(t2, n2) {
    let r2 = new _a2(), i2 = this.size - 1;
    if (t2 === void 0) return r2;
    t2 < 0 && (t2 += this.size), n2 !== void 0 && n2 > 0 && (i2 = n2 - 1);
    for (let e2 = t2; e2 <= i2; e2++) {
      let t3 = this.keyAt(e2), n3 = this.get(t3);
      r2.set(t3, n3);
    }
    return r2;
  }
  every(e2, t2) {
    let n2 = 0;
    for (let r2 of this) {
      if (!Reflect.apply(e2, t2, [r2, n2, this])) return false;
      n2++;
    }
    return true;
  }
  some(e2, t2) {
    let n2 = 0;
    for (let r2 of this) {
      if (Reflect.apply(e2, t2, [r2, n2, this])) return true;
      n2++;
    }
    return false;
  }
}, _e2 = new WeakMap(), X(_a2, `OrderedDict`), _a2);
function Ao(e2, t2) {
  if (`at` in Array.prototype) return Array.prototype.at.call(e2, t2);
  let n2 = jo(e2, t2);
  return n2 === -1 ? void 0 : e2[n2];
}
X(Ao, `at`);
function jo(e2, t2) {
  let n2 = e2.length, r2 = Mo(t2), i2 = r2 >= 0 ? r2 : n2 + r2;
  return i2 < 0 || i2 >= n2 ? -1 : i2;
}
X(jo, `toSafeIndex`);
function Mo(e2) {
  return e2 !== e2 || e2 === 0 ? 0 : Math.trunc(e2);
}
X(Mo, `toSafeInteger`);
function No(e2) {
  let t2 = e2 + `CollectionProvider`, [n2, r2] = E(t2), [i2, a2] = n2(t2, { collectionElement: null, collectionRef: { current: null }, collectionRefObject: { current: null }, itemMap: new ko(), setItemMap: X(() => void 0, `setItemMap`) }), s2 = X(({ state: e3, ...t3 }) => e3 ? (0, S.jsx)(l2, { ...t3, state: e3 }) : (0, S.jsx)(c2, { ...t3 }), `CollectionProvider`);
  s2.displayName = t2;
  let c2 = X((e3) => {
    let t3 = g2();
    return (0, S.jsx)(l2, { ...e3, state: t3 });
  }, `CollectionInit`);
  c2.displayName = t2 + `Init`;
  let l2 = X((e3) => {
    let { scope: t3, children: n3, state: r3 } = e3, a3 = o.useRef(null), [s3, c3] = o.useState(null), l3 = y(a3, c3), [u3, d3] = r3;
    return o.useEffect(() => {
      if (!s3) return;
      let e4 = Lo(() => {
      });
      return e4.observe(s3, { childList: true, subtree: true }), () => {
        e4.disconnect();
      };
    }, [s3]), (0, S.jsx)(i2, { scope: t3, itemMap: u3, setItemMap: d3, collectionRef: l3, collectionRefObject: a3, collectionElement: s3, children: n3 });
  }, `CollectionProviderImpl`);
  l2.displayName = t2 + `Impl`;
  let u2 = e2 + `CollectionSlot`, d2 = j(u2), f2 = o.forwardRef((e3, t3) => {
    let { scope: n3, children: r3 } = e3, i3 = y(t3, a2(u2, n3).collectionRef);
    return (0, S.jsx)(d2, { ref: i3, children: r3 });
  });
  f2.displayName = u2;
  let p2 = e2 + `CollectionItemSlot`, m2 = j(p2), h2 = o.forwardRef((e3, t3) => {
    let { scope: n3, children: r3, ...i3 } = e3, s3 = o.useRef(null), [c3, l3] = o.useState(null), u3 = y(t3, s3, l3), { setItemMap: d3 } = a2(p2, n3), f3 = o.useRef(i3);
    Po(f3.current, i3) || (f3.current = i3);
    let h3 = f3.current;
    return o.useEffect(() => {
      let e4 = h3;
      return d3((t4) => c3 ? t4.has(c3) ? t4.set(c3, { ...e4, element: c3 }).toSorted(Io) : (t4.set(c3, { ...e4, element: c3 }), t4.toSorted(Io)) : t4), () => {
        d3((e5) => !c3 || !e5.has(c3) ? e5 : (e5.delete(c3), new ko(e5)));
      };
    }, [c3, h3, d3]), (0, S.jsx)(m2, { "data-radix-collection-item": ``, ref: u3, children: r3 });
  });
  h2.displayName = p2;
  function g2() {
    return o.useState(new ko());
  }
  X(g2, `useInitCollection`);
  function _2(t3) {
    let { itemMap: n3 } = a2(e2 + `CollectionConsumer`, t3);
    return n3;
  }
  return X(_2, `useCollection`), [{ Provider: s2, Slot: f2, ItemSlot: h2 }, { createCollectionScope: r2, useCollection: _2, useInitCollection: g2 }];
}
X(No, `createCollection`);
function Po(e2, t2) {
  if (e2 === t2) return true;
  if (typeof e2 != `object` || typeof t2 != `object` || e2 == null || t2 == null) return false;
  let n2 = Object.keys(e2), r2 = Object.keys(t2);
  if (n2.length !== r2.length) return false;
  for (let r3 of n2) if (!Object.prototype.hasOwnProperty.call(t2, r3) || e2[r3] !== t2[r3]) return false;
  return true;
}
X(Po, `shallowEqual`);
function Fo(e2, t2) {
  return !!(t2.compareDocumentPosition(e2) & Node.DOCUMENT_POSITION_PRECEDING);
}
X(Fo, `isElementPreceding`);
function Io(e2, t2) {
  return !e2[1].element || !t2[1].element ? 0 : Fo(e2[1].element, t2[1].element) ? -1 : 1;
}
X(Io, `sortByDocumentPosition`);
function Lo(e2) {
  return new MutationObserver((t2) => {
    for (let n2 of t2) if (n2.type === `childList`) {
      e2();
      return;
    }
  });
}
X(Lo, `getChildListObserver`);
var Ro = Object.defineProperty, zo = (e2, t2) => Ro(e2, `name`, { value: t2, configurable: true }), Bo = o.createContext(void 0);
function Vo(e2) {
  let t2 = o.useContext(Bo);
  return e2 || t2 || `ltr`;
}
zo(Vo, `useDirection`);
var Ho = Object.defineProperty, Uo = (e2, t2) => Ho(e2, `name`, { value: t2, configurable: true });
function Wo(e2) {
  let t2 = o.useRef({ value: e2, previous: e2 });
  return o.useMemo(() => (t2.current.value !== e2 && (t2.current.previous = t2.current.value, t2.current.value = e2), t2.current.previous), [e2]);
}
Uo(Wo, `usePrevious`);
var Go = Object.freeze({ position: `absolute`, border: 0, width: 1, height: 1, padding: 0, margin: -1, overflow: `hidden`, clip: `rect(0, 0, 0, 0)`, whiteSpace: `nowrap`, wordWrap: `normal` }), Ko = Object.defineProperty, Z = (e2, t2) => Ko(e2, `name`, { value: t2, configurable: true }), qo = [` `, `Enter`, `ArrowUp`, `ArrowDown`], Jo = [` `, `Enter`], Yo = `Select`, [Xo, Zo, Qo] = Do(Yo), [$o, es] = E(Yo, [Qo, hr]), ts = hr(), [ns, rs] = $o(Yo), [is, as] = $o(Yo);
function os(e2) {
  let { __scopeSelect: t2, children: n2, open: r2, defaultOpen: i2, onOpenChange: a2, value: s2, defaultValue: c2, onValueChange: l2, dir: u2, name: d2, autoComplete: f2, disabled: p2, required: m2, form: h2, internal_do_not_use_render: g2 } = e2, _2 = ts(t2), [v2, y2] = o.useState(null), [b2, x2] = o.useState(null), [C2, w2] = o.useState(false), T2 = Vo(u2), [E2, D2] = K({ prop: r2, defaultProp: i2 ?? false, onChange: a2, caller: Yo }), [O2, k2] = K({ prop: s2, defaultProp: c2, onChange: l2, caller: Yo }), A2 = o.useRef(null), j2 = o.useRef(O2);
  o.useEffect(() => {
    let e3 = h2 ? v2 == null ? void 0 : v2.ownerDocument.getElementById(h2) : v2 == null ? void 0 : v2.form;
    if (e3 instanceof HTMLFormElement) {
      let t3 = Z(() => k2(j2.current), `reset`);
      return e3.addEventListener(`reset`, t3), () => e3.removeEventListener(`reset`, t3);
    }
  }, [h2, v2, k2]);
  let M2 = !v2 || !!h2 || !!v2.closest(`form`), [N2, P2] = o.useState(/* @__PURE__ */ new Set()), F2 = W(), I2 = Array.from(N2).map((e3) => e3.props.value).join(`;`), L2 = o.useCallback((e3) => {
    P2((t3) => new Set(t3).add(e3));
  }, []), R2 = o.useCallback((e3) => {
    P2((t3) => {
      let n3 = new Set(t3);
      return n3.delete(e3), n3;
    });
  }, []), ee2 = { required: m2, trigger: v2, onTriggerChange: y2, valueNode: b2, onValueNodeChange: x2, valueNodeHasChildren: C2, onValueNodeHasChildrenChange: w2, contentId: F2, value: O2, onValueChange: k2, open: E2, onOpenChange: D2, dir: T2, triggerPointerDownPosRef: A2, disabled: p2, name: d2, autoComplete: f2, form: h2, nativeOptions: N2, nativeSelectKey: I2, isFormControl: M2 };
  return (0, S.jsx)(Or, { ..._2, children: (0, S.jsx)(ns, { scope: t2, ...ee2, children: (0, S.jsx)(Xo.Provider, { scope: t2, children: (0, S.jsx)(is, { scope: t2, onNativeOptionAdd: L2, onNativeOptionRemove: R2, children: qs(g2) ? g2(ee2) : n2 }) }) }) });
}
Z(os, `SelectProvider`);
var ss = Z((e2) => {
  let { __scopeSelect: t2, children: n2, ...r2 } = e2;
  return (0, S.jsx)(os, { __scopeSelect: t2, ...r2, internal_do_not_use_render: ({ isFormControl: e3 }) => (0, S.jsxs)(S.Fragment, { children: [n2, e3 ? (0, S.jsx)(Ks, { __scopeSelect: t2 }) : null] }) });
}, `Select`), cs = `SelectTrigger`, ls = o.forwardRef(Z(function(e2, t2) {
  let { __scopeSelect: n2, disabled: r2 = false, ...i2 } = e2, a2 = ts(n2), s2 = rs(cs, n2), c2 = s2.disabled || r2, l2 = y(t2, s2.onTriggerChange), d2 = Zo(n2), f2 = o.useRef(`touch`), [p2, m2, h2] = Ys((e3) => {
    let t3 = d2().filter((e4) => !e4.disabled), n3 = Xs(t3, e3, t3.find((e4) => e4.value === s2.value));
    n3 !== void 0 && s2.onValueChange(n3.value);
  }), g2 = Z((e3) => {
    c2 || (s2.onOpenChange(true), h2()), e3 && (s2.triggerPointerDownPosRef.current = { x: Math.round(e3.pageX), y: Math.round(e3.pageY) });
  }, `handleOpen`);
  return (0, S.jsx)(kr, { asChild: true, ...a2, children: (0, S.jsx)(z.button, { type: `button`, role: `combobox`, "aria-controls": s2.open ? s2.contentId : void 0, "aria-expanded": s2.open, "aria-required": s2.required, "aria-autocomplete": `none`, dir: s2.dir, "data-state": s2.open ? `open` : `closed`, disabled: c2, "data-disabled": c2 ? `` : void 0, "data-placeholder": Js(s2.value) ? `` : void 0, ...i2, ref: l2, onClick: u(i2.onClick, (e3) => {
    e3.currentTarget.focus(), f2.current !== `mouse` && g2(e3);
  }), onPointerDown: u(i2.onPointerDown, (e3) => {
    f2.current = e3.pointerType;
    let t3 = e3.target;
    t3.hasPointerCapture(e3.pointerId) && t3.releasePointerCapture(e3.pointerId), e3.button === 0 && e3.ctrlKey === false && e3.pointerType === `mouse` && (g2(e3), e3.preventDefault());
  }), onKeyDown: u(i2.onKeyDown, (e3) => {
    let t3 = p2.current !== ``;
    !(e3.ctrlKey || e3.altKey || e3.metaKey) && e3.key.length === 1 && m2(e3.key), !(t3 && e3.key === ` `) && qo.includes(e3.key) && (g2(), e3.preventDefault());
  }) }) });
}, `SelectTrigger`)), us = `SelectValue`, ds = o.forwardRef(Z(function(e2, t2) {
  let { __scopeSelect: n2, className: r2, style: i2, children: a2, placeholder: s2 = ``, ...c2 } = e2, l2 = rs(us, n2), { onValueNodeHasChildrenChange: u2 } = l2, d2 = a2 !== void 0, f2 = y(t2, l2.onValueNodeChange);
  U(() => {
    u2(d2);
  }, [u2, d2]);
  let p2 = Js(l2.value);
  return (0, S.jsx)(z.span, { ...c2, asChild: !p2 && c2.asChild, ref: f2, style: { pointerEvents: `none` }, children: (0, S.jsx)(o.Fragment, { children: p2 ? s2 : a2 }, p2 ? `placeholder` : `value`) });
}, `SelectValue`)), fs = o.forwardRef(Z(function(e2, t2) {
  let { __scopeSelect: n2, children: r2, ...i2 } = e2;
  return (0, S.jsx)(z.span, { "aria-hidden": true, ...i2, ref: t2, children: r2 || `▼` });
}, `SelectIcon`)), [ps, ms] = $o(`SelectPortal`, { forceMount: void 0 }), hs = Z((e2) => {
  let { __scopeSelect: t2, forceMount: n2, ...r2 } = e2;
  return (0, S.jsx)(ps, { scope: e2.__scopeSelect, forceMount: n2, children: (0, S.jsx)(Mr, { asChild: true, ...r2 }) });
}, `SelectPortal`), gs = `SelectContent`, _s = o.forwardRef(Z(function(e2, t2) {
  let n2 = ms(gs, e2.__scopeSelect), { forceMount: r2 = n2.forceMount, ...i2 } = e2, a2 = rs(gs, e2.__scopeSelect), [s2, c2] = o.useState();
  return U(() => {
    c2(new DocumentFragment());
  }, []), (0, S.jsx)(Ir, { present: r2 || a2.open, children: ({ present: e3 }) => e3 ? (0, S.jsx)(Cs, { ...i2, ref: t2 }) : (0, S.jsx)(vs, { ...i2, fragment: s2 }) });
}, `SelectContent`)), vs = o.forwardRef(Z(function(e2, t2) {
  let { __scopeSelect: n2, children: r2, fragment: i2 } = e2;
  return i2 ? O.createPortal((0, S.jsx)(bs, { scope: n2, children: (0, S.jsx)(Xo.Slot, { scope: n2, children: (0, S.jsx)(`div`, { ref: t2, children: r2 }) }) }), i2) : null;
}, `SelectContentFragment`)), ys = 10, [bs, xs] = $o(gs), Ss = j(`SelectContent.RemoveScroll`), Cs = o.forwardRef(Z(function(e2, t2) {
  let { __scopeSelect: n2 } = e2, { position: r2 = `item-aligned`, onCloseAutoFocus: i2, onEscapeKeyDown: a2, onPointerDownOutside: s2, side: c2, sideOffset: l2, align: d2, alignOffset: f2, arrowPadding: p2, collisionBoundary: m2, collisionPadding: h2, sticky: g2, hideWhenDetached: _2, avoidCollisions: v2, ...b2 } = e2, x2 = rs(gs, n2), [C2, w2] = o.useState(null), [T2, E2] = o.useState(null), D2 = y(t2, w2), [O2, k2] = o.useState(null), [A2, j2] = o.useState(null), M2 = Zo(n2), [N2, P2] = o.useState(false), F2 = o.useRef(false);
  o.useEffect(() => {
    if (C2) return ci(C2);
  }, [C2]), ke();
  let I2 = o.useCallback((e3) => {
    let [t3, ...n3] = M2().map((e4) => e4.ref.current), [r3] = n3.slice(-1), i3 = document.activeElement;
    for (let n4 of e3) if (n4 === i3 || (n4 == null ? void 0 : n4.scrollIntoView({ block: `nearest` }), n4 === t3 && T2 && (T2.scrollTop = 0), n4 === r3 && T2 && (T2.scrollTop = T2.scrollHeight), n4 == null ? void 0 : n4.focus(), document.activeElement !== i3)) return;
  }, [M2, T2]), L2 = o.useCallback(() => I2([O2, C2]), [I2, O2, C2]);
  o.useEffect(() => {
    N2 && L2();
  }, [N2, L2]);
  let { onOpenChange: R2, triggerPointerDownPosRef: ee2 } = x2;
  o.useEffect(() => {
    if (C2) {
      let e3 = { x: 0, y: 0 }, t3 = Z((t4) => {
        var _a3, _b;
        e3 = { x: Math.abs(Math.round(t4.pageX) - (((_a3 = ee2.current) == null ? void 0 : _a3.x) ?? 0)), y: Math.abs(Math.round(t4.pageY) - (((_b = ee2.current) == null ? void 0 : _b.y) ?? 0)) };
      }, `handlePointerMove`), n3 = Z((n4) => {
        e3.x <= 10 && e3.y <= 10 ? n4.preventDefault() : n4.composedPath().includes(C2) || R2(false), document.removeEventListener(`pointermove`, t3), ee2.current = null;
      }, `handlePointerUp`);
      return ee2.current !== null && (document.addEventListener(`pointermove`, t3), document.addEventListener(`pointerup`, n3, { capture: true, once: true })), () => {
        document.removeEventListener(`pointermove`, t3), document.removeEventListener(`pointerup`, n3, { capture: true });
      };
    }
  }, [C2, R2, ee2]), o.useEffect(() => {
    let e3 = Z(() => R2(false), `close`);
    return window.addEventListener(`blur`, e3), window.addEventListener(`resize`, e3), () => {
      window.removeEventListener(`blur`, e3), window.removeEventListener(`resize`, e3);
    };
  }, [R2]);
  let [te2, ne2] = Ys((e3) => {
    let t3 = M2().filter((e4) => !e4.disabled), n3 = Xs(t3, e3, t3.find((e4) => e4.ref.current === document.activeElement));
    n3 && setTimeout(() => {
      var _a3;
      return (_a3 = n3.ref.current) == null ? void 0 : _a3.focus();
    });
  }), re2 = o.useCallback((e3, t3, n3) => {
    let r3 = !F2.current && !n3;
    (x2.value !== void 0 && x2.value === t3 || r3) && (k2(e3), r3 && (F2.current = true));
  }, [x2.value]), ie2 = o.useCallback(() => C2 == null ? void 0 : C2.focus(), [C2]), ae2 = o.useCallback((e3, t3, n3) => {
    let r3 = !F2.current && !n3;
    (x2.value !== void 0 && x2.value === t3 || r3) && j2(e3);
  }, [x2.value]), oe2 = r2 === `popper` ? Ts : ws, se2 = oe2 === Ts ? { side: c2, sideOffset: l2, align: d2, alignOffset: f2, arrowPadding: p2, collisionBoundary: m2, collisionPadding: h2, sticky: g2, hideWhenDetached: _2, avoidCollisions: v2 } : {};
  return (0, S.jsx)(bs, { scope: n2, content: C2, viewport: T2, onViewportChange: E2, itemRefCallback: re2, selectedItem: O2, onItemLeave: ie2, itemTextRefCallback: ae2, focusSelectedItem: L2, selectedItemText: A2, position: r2, isPositioned: N2, searchRef: te2, children: (0, S.jsx)(ya, { as: Ss, allowPinchZoom: true, children: (0, S.jsx)(Fe, { asChild: true, trapped: x2.open, onMountAutoFocus: (e3) => {
    e3.preventDefault();
  }, onUnmountAutoFocus: u(i2, (e3) => {
    var _a3;
    (_a3 = x2.trigger) == null ? void 0 : _a3.focus({ preventScroll: true }), e3.preventDefault();
  }), children: (0, S.jsx)(_e, { asChild: true, disableOutsidePointerEvents: true, onEscapeKeyDown: a2, onPointerDownOutside: s2, onFocusOutside: (e3) => e3.preventDefault(), onDismiss: () => x2.onOpenChange(false), children: (0, S.jsx)(oe2, { role: `listbox`, id: x2.contentId, "data-state": x2.open ? `open` : `closed`, dir: x2.dir, onContextMenu: (e3) => e3.preventDefault(), ...b2, ...se2, onPlaced: () => P2(true), ref: D2, style: { display: `flex`, flexDirection: `column`, outline: `none`, ...b2.style }, onKeyDown: u(b2.onKeyDown, (e3) => {
    let t3 = e3.ctrlKey || e3.altKey || e3.metaKey;
    if (e3.key === `Tab` && e3.preventDefault(), !t3 && e3.key.length === 1 && ne2(e3.key), [`ArrowUp`, `ArrowDown`, `Home`, `End`].includes(e3.key)) {
      let t4 = M2().filter((e4) => !e4.disabled).map((e4) => e4.ref.current);
      if ([`ArrowUp`, `End`].includes(e3.key) && (t4 = t4.slice().reverse()), [`ArrowUp`, `ArrowDown`].includes(e3.key)) {
        let n3 = e3.target, r3 = t4.indexOf(n3);
        t4 = t4.slice(r3 + 1);
      }
      setTimeout(() => I2(t4)), e3.preventDefault();
    }
  }) }) }) }) }) });
}, `SelectContentImpl`)), ws = o.forwardRef(Z(function(e2, t2) {
  let { __scopeSelect: n2, onPlaced: r2, ...i2 } = e2, a2 = rs(gs, n2), s2 = xs(gs, n2), [c2, l2] = o.useState(null), [u2, d2] = o.useState(null), f2 = y(t2, d2), p2 = Zo(n2), m2 = o.useRef(false), h2 = o.useRef(true), { viewport: g2, selectedItem: _2, selectedItemText: v2, focusSelectedItem: b2 } = s2, x2 = o.useCallback(() => {
    if (a2.trigger && a2.valueNode && c2 && u2 && g2 && _2 && v2) {
      let e3 = a2.trigger.getBoundingClientRect(), t3 = u2.getBoundingClientRect(), n3 = a2.valueNode.getBoundingClientRect(), i3 = v2.getBoundingClientRect();
      if (a2.dir !== `rtl`) {
        let r3 = i3.left - t3.left, a3 = n3.left - r3, o3 = e3.left - a3, s4 = e3.width + o3, l4 = Math.max(s4, t3.width), u3 = window.innerWidth - ys, d4 = To(a3, [ys, Math.max(ys, u3 - l4)]);
        c2.style.minWidth = s4 + `px`, c2.style.left = d4 + `px`;
      } else {
        let r3 = t3.right - i3.right, a3 = window.innerWidth - n3.right - r3, o3 = window.innerWidth - e3.right - a3, s4 = e3.width + o3, l4 = Math.max(s4, t3.width), u3 = window.innerWidth - ys, d4 = To(a3, [ys, Math.max(ys, u3 - l4)]);
        c2.style.minWidth = s4 + `px`, c2.style.right = d4 + `px`;
      }
      let o2 = p2(), s3 = window.innerHeight - ys * 2, l3 = g2.scrollHeight, d3 = window.getComputedStyle(u2), f3 = parseInt(d3.borderTopWidth, 10), h3 = parseInt(d3.paddingTop, 10), y2 = parseInt(d3.borderBottomWidth, 10), b3 = parseInt(d3.paddingBottom, 10), x3 = f3 + h3 + l3 + b3 + y2, S2 = Math.min(_2.offsetHeight * 5, x3), C3 = window.getComputedStyle(g2), w3 = parseInt(C3.paddingTop, 10), T3 = parseInt(C3.paddingBottom, 10), E2 = e3.top + e3.height / 2 - ys, D2 = s3 - E2, O2 = _2.offsetHeight / 2, k2 = _2.offsetTop + O2, A2 = f3 + h3 + k2, j2 = x3 - A2;
      if (A2 <= E2) {
        let e4 = o2.length > 0 && _2 === o2[o2.length - 1].ref.current;
        c2.style.bottom = `0px`;
        let t4 = u2.clientHeight - g2.offsetTop - g2.offsetHeight, n4 = A2 + Math.max(D2, O2 + (e4 ? T3 : 0) + t4 + y2);
        c2.style.height = n4 + `px`;
      } else {
        let e4 = o2.length > 0 && _2 === o2[0].ref.current;
        c2.style.top = `0px`;
        let t4 = Math.max(E2, f3 + g2.offsetTop + (e4 ? w3 : 0) + O2) + j2;
        c2.style.height = t4 + `px`, g2.scrollTop = A2 - E2 + g2.offsetTop;
      }
      c2.style.margin = `${ys}px 0`, c2.style.minHeight = S2 + `px`, c2.style.maxHeight = s3 + `px`, r2 == null ? void 0 : r2(), requestAnimationFrame(() => m2.current = true);
    }
  }, [p2, a2.trigger, a2.valueNode, c2, u2, g2, _2, v2, a2.dir, r2]);
  U(() => x2(), [x2]);
  let [C2, w2] = o.useState();
  U(() => {
    u2 && w2(window.getComputedStyle(u2).zIndex);
  }, [u2]);
  let T2 = o.useCallback((e3) => {
    e3 && h2.current === true && (x2(), b2 == null ? void 0 : b2(), h2.current = false);
  }, [x2, b2]);
  return (0, S.jsx)(Es, { scope: n2, contentWrapper: c2, shouldExpandOnScrollRef: m2, onScrollButtonChange: T2, children: (0, S.jsx)(`div`, { ref: l2, style: { display: `flex`, flexDirection: `column`, position: `fixed`, zIndex: C2 }, children: (0, S.jsx)(z.div, { ...i2, ref: f2, style: { boxSizing: `border-box`, maxHeight: `100%`, ...i2.style } }) }) });
}, `SelectItemAlignedPosition`)), Ts = o.forwardRef(Z(function(e2, t2) {
  let { __scopeSelect: n2, align: r2 = `start`, collisionPadding: i2 = ys, ...a2 } = e2, o2 = ts(n2);
  return (0, S.jsx)(Ar, { ...o2, ...a2, ref: t2, align: r2, collisionPadding: i2, style: { boxSizing: `border-box`, ...a2.style, "--radix-select-content-transform-origin": `var(--radix-popper-transform-origin)`, "--radix-select-content-available-width": `var(--radix-popper-available-width)`, "--radix-select-content-available-height": `var(--radix-popper-available-height)`, "--radix-select-trigger-width": `var(--radix-popper-anchor-width)`, "--radix-select-trigger-height": `var(--radix-popper-anchor-height)` } });
}, `SelectPopperPosition`)), [Es, Ds] = $o(gs, {}), Os = `SelectViewport`, ks = o.forwardRef(Z(function(e2, t2) {
  let { __scopeSelect: n2, nonce: r2, ...i2 } = e2, a2 = xs(Os, n2), s2 = Ds(Os, n2), c2 = y(t2, a2.onViewportChange), l2 = o.useRef(0);
  return (0, S.jsxs)(S.Fragment, { children: [(0, S.jsx)(`style`, { dangerouslySetInnerHTML: { __html: `[data-radix-select-viewport]{scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;}[data-radix-select-viewport]::-webkit-scrollbar{display:none}` }, nonce: r2 }), (0, S.jsx)(Xo.Slot, { scope: n2, children: (0, S.jsx)(z.div, { "data-radix-select-viewport": ``, role: `presentation`, ...i2, ref: c2, style: { position: `relative`, flex: 1, overflow: `hidden auto`, ...i2.style }, onScroll: u(i2.onScroll, (e3) => {
    let t3 = e3.currentTarget, { contentWrapper: n3, shouldExpandOnScrollRef: r3 } = s2;
    if ((r3 == null ? void 0 : r3.current) && n3) {
      let e4 = Math.abs(l2.current - t3.scrollTop);
      if (e4 > 0) {
        let r4 = window.innerHeight - ys * 2, i3 = parseFloat(n3.style.minHeight), a3 = parseFloat(n3.style.height), o2 = Math.max(i3, a3);
        if (o2 < r4) {
          let i4 = o2 + e4, a4 = Math.min(r4, i4), s3 = i4 - a4;
          n3.style.height = a4 + `px`, n3.style.bottom === `0px` && (t3.scrollTop = s3 > 0 ? s3 : 0, n3.style.justifyContent = `flex-end`);
        }
      }
    }
    l2.current = t3.scrollTop;
  }) }) })] });
}, `SelectViewport`)), [As, js] = $o(`SelectGroup`), Ms = `SelectItem`, [Ns, Ps] = $o(Ms), Fs = o.forwardRef(Z(function(e2, t2) {
  let { __scopeSelect: n2, value: r2, disabled: i2 = false, textValue: a2, ...s2 } = e2, c2 = rs(Ms, n2), l2 = xs(Ms, n2), d2 = c2.value === r2, [f2, p2] = o.useState(a2 ?? ``), [m2, h2] = o.useState(false), g2 = y(t2, B((e3) => {
    var _a3;
    return (_a3 = l2.itemRefCallback) == null ? void 0 : _a3.call(l2, e3, r2, i2);
  })), _2 = W(), v2 = o.useRef(`touch`), b2 = Z(() => {
    i2 || (c2.onValueChange(r2), c2.onOpenChange(false));
  }, `handleSelect`);
  return (0, S.jsx)(Ns, { scope: n2, value: r2, disabled: i2, textId: _2, isSelected: d2, onItemTextChange: o.useCallback((e3) => {
    p2((t3) => t3 || ((e3 == null ? void 0 : e3.textContent) ?? ``).trim());
  }, []), children: (0, S.jsx)(Xo.ItemSlot, { scope: n2, value: r2, disabled: i2, textValue: f2, children: (0, S.jsx)(z.div, { role: `option`, "aria-labelledby": _2, "data-highlighted": m2 ? `` : void 0, "aria-selected": d2 && m2, "data-state": d2 ? `checked` : `unchecked`, "aria-disabled": i2 || void 0, "data-disabled": i2 ? `` : void 0, tabIndex: i2 ? void 0 : -1, ...s2, ref: g2, onFocus: u(s2.onFocus, () => h2(true)), onBlur: u(s2.onBlur, () => h2(false)), onClick: u(s2.onClick, () => {
    v2.current !== `mouse` && b2();
  }), onPointerUp: u(s2.onPointerUp, () => {
    v2.current === `mouse` && b2();
  }), onPointerDown: u(s2.onPointerDown, (e3) => {
    v2.current = e3.pointerType;
  }), onPointerMove: u(s2.onPointerMove, (e3) => {
    var _a3;
    v2.current = e3.pointerType, i2 ? (_a3 = l2.onItemLeave) == null ? void 0 : _a3.call(l2) : v2.current === `mouse` && e3.currentTarget.focus({ preventScroll: true });
  }), onPointerLeave: u(s2.onPointerLeave, (e3) => {
    var _a3;
    e3.currentTarget === document.activeElement && ((_a3 = l2.onItemLeave) == null ? void 0 : _a3.call(l2));
  }), onKeyDown: u(s2.onKeyDown, (e3) => {
    var _a3;
    i2 || e3.target !== e3.currentTarget || (((_a3 = l2.searchRef) == null ? void 0 : _a3.current) === `` || e3.key !== ` `) && (Jo.includes(e3.key) && b2(), e3.key === ` ` && e3.preventDefault());
  }) }) }) });
}, `SelectItem`)), Is = `SelectItemText`, Ls = o.forwardRef(Z(function(e2, t2) {
  let { __scopeSelect: n2, className: r2, style: i2, ...a2 } = e2, s2 = rs(Is, n2), c2 = xs(Is, n2), l2 = Ps(Is, n2), u2 = as(Is, n2), [d2, f2] = o.useState(null), p2 = B((e3) => {
    var _a3;
    return (_a3 = c2.itemTextRefCallback) == null ? void 0 : _a3.call(c2, e3, l2.value, l2.disabled);
  }), m2 = y(t2, f2, l2.onItemTextChange, p2), h2 = d2 == null ? void 0 : d2.textContent, g2 = o.useMemo(() => (0, S.jsx)(`option`, { value: l2.value, disabled: l2.disabled, children: h2 }, l2.value), [l2.disabled, l2.value, h2]), { onNativeOptionAdd: _2, onNativeOptionRemove: v2 } = u2;
  return U(() => (_2(g2), () => v2(g2)), [_2, v2, g2]), (0, S.jsxs)(S.Fragment, { children: [(0, S.jsx)(z.span, { id: l2.textId, ...a2, ref: m2 }), l2.isSelected && s2.valueNode && !s2.valueNodeHasChildren && !Js(s2.value) ? O.createPortal(a2.children, s2.valueNode) : null] });
}, `SelectItemText`)), Rs = `SelectItemIndicator`, zs = o.forwardRef(Z(function(e2, t2) {
  let { __scopeSelect: n2, ...r2 } = e2;
  return Ps(Rs, n2).isSelected ? (0, S.jsx)(z.span, { "aria-hidden": true, ...r2, ref: t2 }) : null;
}, `SelectItemIndicator`)), Bs = `SelectScrollUpButton`, Vs = o.forwardRef(Z(function(e2, t2) {
  let n2 = xs(Bs, e2.__scopeSelect), r2 = Ds(Bs, e2.__scopeSelect), [i2, a2] = o.useState(false), s2 = y(t2, r2.onScrollButtonChange);
  return U(() => {
    if (n2.viewport && n2.isPositioned) {
      let e3 = function() {
        let e4 = t3.scrollTop > 0;
        a2(e4);
      };
      Z(e3, `handleScroll`);
      let t3 = n2.viewport;
      return e3(), t3.addEventListener(`scroll`, e3), () => t3.removeEventListener(`scroll`, e3);
    }
  }, [n2.viewport, n2.isPositioned]), i2 ? (0, S.jsx)(Ws, { ...e2, ref: s2, onAutoScroll: () => {
    let { viewport: e3, selectedItem: t3 } = n2;
    e3 && t3 && (e3.scrollTop -= t3.offsetHeight);
  } }) : null;
}, `SelectScrollUpButton`)), Hs = `SelectScrollDownButton`, Us = o.forwardRef(Z(function(e2, t2) {
  let n2 = xs(Hs, e2.__scopeSelect), r2 = Ds(Hs, e2.__scopeSelect), [i2, a2] = o.useState(false), s2 = y(t2, r2.onScrollButtonChange);
  return U(() => {
    if (n2.viewport && n2.isPositioned) {
      let e3 = function() {
        let e4 = t3.scrollHeight - t3.clientHeight, n3 = Math.ceil(t3.scrollTop) < e4;
        a2(n3);
      };
      Z(e3, `handleScroll`);
      let t3 = n2.viewport;
      return e3(), t3.addEventListener(`scroll`, e3), () => t3.removeEventListener(`scroll`, e3);
    }
  }, [n2.viewport, n2.isPositioned]), i2 ? (0, S.jsx)(Ws, { ...e2, ref: s2, onAutoScroll: () => {
    let { viewport: e3, selectedItem: t3 } = n2;
    e3 && t3 && (e3.scrollTop += t3.offsetHeight);
  } }) : null;
}, `SelectScrollDownButton`)), Ws = o.forwardRef(Z(function(e2, t2) {
  let { __scopeSelect: n2, onAutoScroll: r2, ...i2 } = e2, a2 = xs(`SelectScrollButton`, n2), s2 = o.useRef(null), c2 = Zo(n2), l2 = o.useCallback(() => {
    s2.current !== null && (window.clearInterval(s2.current), s2.current = null);
  }, []);
  return o.useEffect(() => () => l2(), [l2]), U(() => {
    var _a3, _b;
    (_b = (_a3 = c2().find((e3) => e3.ref.current === document.activeElement)) == null ? void 0 : _a3.ref.current) == null ? void 0 : _b.scrollIntoView({ block: `nearest` });
  }, [c2]), (0, S.jsx)(z.div, { "aria-hidden": true, ...i2, ref: t2, style: { flexShrink: 0, ...i2.style }, onPointerDown: u(i2.onPointerDown, () => {
    s2.current === null && (s2.current = window.setInterval(r2, 50));
  }), onPointerMove: u(i2.onPointerMove, () => {
    var _a3;
    (_a3 = a2.onItemLeave) == null ? void 0 : _a3.call(a2), s2.current === null && (s2.current = window.setInterval(r2, 50));
  }), onPointerLeave: u(i2.onPointerLeave, () => {
    l2();
  }) });
}, `SelectScrollButtonImpl`)), Gs = `SelectBubbleInput`, Ks = o.forwardRef(Z(function({ __scopeSelect: e2, ...t2 }, n2) {
  let r2 = rs(Gs, e2), { value: i2, onValueChange: a2, required: s2, disabled: c2, name: l2, autoComplete: u2, form: d2 } = r2, { nativeOptions: f2, nativeSelectKey: p2 } = r2, m2 = o.useRef(null), h2 = y(n2, m2), g2 = i2 ?? ``, _2 = Wo(g2), v2 = Array.from(f2).some((e3) => (e3.props.value ?? ``) === ``);
  return o.useEffect(() => {
    let e3 = m2.current;
    if (!e3) return;
    let t3 = window.HTMLSelectElement.prototype, n3 = Object.getOwnPropertyDescriptor(t3, `value`).set;
    if (_2 !== g2 && n3) {
      let t4 = new Event(`change`, { bubbles: true });
      n3.call(e3, g2), e3.dispatchEvent(t4);
    }
  }, [_2, g2]), (0, S.jsxs)(z.select, { "aria-hidden": true, required: s2, tabIndex: -1, name: l2, autoComplete: u2, disabled: c2, form: d2, onChange: (e3) => a2(e3.target.value), ...t2, style: { ...Go, ...t2.style }, ref: h2, defaultValue: g2, children: [Js(i2) && !v2 ? (0, S.jsx)(`option`, { value: `` }) : null, Array.from(f2)] }, p2);
}, `SelectBubbleInput`));
function qs(e2) {
  return typeof e2 == `function`;
}
Z(qs, `isFunction`);
function Js(e2) {
  return e2 === `` || e2 === void 0;
}
Z(Js, `shouldShowPlaceholder`);
function Ys(e2) {
  let t2 = B(e2), n2 = o.useRef(``), r2 = o.useRef(0), i2 = o.useCallback((e3) => {
    let i3 = n2.current + e3;
    t2(i3), Z(function e4(t3) {
      n2.current = t3, window.clearTimeout(r2.current), t3 !== `` && (r2.current = window.setTimeout(() => e4(``), 1e3));
    }, `updateSearch`)(i3);
  }, [t2]), a2 = o.useCallback(() => {
    n2.current = ``, window.clearTimeout(r2.current);
  }, []);
  return o.useEffect(() => () => window.clearTimeout(r2.current), []), [n2, i2, a2];
}
Z(Ys, `useTypeaheadSearch`);
function Xs(e2, t2, n2) {
  let r2 = t2.length > 1 && Array.from(t2).every((e3) => e3 === t2[0]) ? t2[0] : t2, i2 = n2 ? e2.indexOf(n2) : -1, a2 = Zs(e2, Math.max(i2, 0));
  r2.length === 1 && (a2 = a2.filter((e3) => e3 !== n2));
  let o2 = a2.find((e3) => e3.textValue.toLowerCase().startsWith(r2.toLowerCase()));
  return o2 === n2 ? void 0 : o2;
}
Z(Xs, `findNextItem`);
function Zs(e2, t2) {
  return e2.map((n2, r2) => e2[(t2 + r2) % e2.length]);
}
Z(Zs, `wrapArray`);
var Qs = Object.defineProperty, $s = (e2, t2) => Qs(e2, `name`, { value: t2, configurable: true }), ec = false;
function tc() {
  let [e2, t2] = o.useState(ec);
  return o.useEffect(() => {
    ec || (ec = true, t2(true));
  }, []), e2;
}
$s(tc, `useIsHydrated`);
var nc = o.useSyncExternalStore;
function rc() {
  return () => {
  };
}
$s(rc, `subscribe`);
function ic() {
  return nc(rc, () => true, () => false);
}
$s(ic, `useIsHydratedModern`);
var ac = typeof nc == `function` ? ic : tc, oc = Object.defineProperty, sc = (e2, t2) => oc(e2, `name`, { value: t2, configurable: true }), cc = `rovingFocusGroup.onEntryFocus`, lc = { bubbles: false, cancelable: true }, uc = `RovingFocusGroup`, [dc, fc, pc] = Do(uc), [mc, hc] = E(uc, [pc]), [gc, _c] = mc(uc), vc = o.forwardRef(sc(function(e2, t2) {
  return (0, S.jsx)(dc.Provider, { scope: e2.__scopeRovingFocusGroup, children: (0, S.jsx)(dc.Slot, { scope: e2.__scopeRovingFocusGroup, children: (0, S.jsx)(yc, { ...e2, ref: t2 }) }) });
}, `RovingFocusGroup`)), yc = o.forwardRef(sc(function(e2, t2) {
  let { __scopeRovingFocusGroup: n2, orientation: r2, loop: i2 = false, dir: a2, currentTabStopId: s2, defaultCurrentTabStopId: c2, onCurrentTabStopIdChange: l2, onEntryFocus: d2, preventScrollOnEntryFocus: f2 = false, ...p2 } = e2, m2 = o.useRef(null), h2 = y(t2, m2), g2 = Vo(a2), [_2, v2] = K({ prop: s2, defaultProp: c2 ?? null, onChange: l2, caller: uc }), [b2, x2] = o.useState(false), C2 = B(d2), w2 = fc(n2), T2 = o.useRef(false), [E2, D2] = o.useState(0);
  return o.useEffect(() => {
    let e3 = m2.current;
    if (e3) return e3.addEventListener(cc, C2), () => e3.removeEventListener(cc, C2);
  }, [C2]), (0, S.jsx)(gc, { scope: n2, orientation: r2, dir: g2, loop: i2, currentTabStopId: _2, onItemFocus: o.useCallback((e3) => v2(e3), [v2]), onItemShiftTab: o.useCallback(() => x2(true), []), onFocusableItemAdd: o.useCallback(() => D2((e3) => e3 + 1), []), onFocusableItemRemove: o.useCallback(() => D2((e3) => e3 - 1), []), children: (0, S.jsx)(z.div, { tabIndex: b2 || E2 === 0 ? -1 : 0, "data-orientation": r2, ...p2, ref: h2, style: { outline: `none`, ...e2.style }, onMouseDown: u(e2.onMouseDown, () => {
    T2.current = true;
  }), onFocus: u(e2.onFocus, (e3) => {
    let t3 = !T2.current;
    if (e3.target === e3.currentTarget && t3 && !b2) {
      let t4 = new CustomEvent(cc, lc);
      if (e3.currentTarget.dispatchEvent(t4), !t4.defaultPrevented) {
        let e4 = w2().filter((e5) => e5.focusable);
        Tc([e4.find((e5) => e5.active), e4.find((e5) => e5.id === _2), ...e4].filter(Boolean).map((e5) => e5.ref.current), f2);
      }
    }
    T2.current = false;
  }), onBlur: u(e2.onBlur, () => x2(false)) }) });
}, `RovingFocusGroupImpl`)), bc = `RovingFocusGroupItem`, xc = o.forwardRef(sc(function(e2, t2) {
  let { __scopeRovingFocusGroup: n2, focusable: r2 = true, active: i2 = false, tabStopId: a2, children: s2, ...c2 } = e2, l2 = W(), d2 = a2 || l2, f2 = _c(bc, n2), p2 = f2.currentTabStopId === d2, m2 = fc(n2), { onFocusableItemAdd: h2, onFocusableItemRemove: g2, currentTabStopId: _2 } = f2, v2 = ac();
  return U(() => {
    if (v2 && r2) return h2(), () => g2();
  }, [v2, r2, h2, g2]), o.useEffect(() => {
    if (!v2 && r2) return h2(), () => g2();
  }, [v2, r2, h2, g2]), (0, S.jsx)(dc.ItemSlot, { scope: n2, id: d2, focusable: r2, active: i2, children: (0, S.jsx)(z.span, { tabIndex: p2 ? 0 : -1, "data-orientation": f2.orientation, ...c2, ref: t2, onMouseDown: u(e2.onMouseDown, (e3) => {
    r2 ? f2.onItemFocus(d2) : e3.preventDefault();
  }), onFocus: u(e2.onFocus, () => f2.onItemFocus(d2)), onKeyDown: u(e2.onKeyDown, (e3) => {
    if (e3.key === `Tab` && e3.shiftKey) {
      f2.onItemShiftTab();
      return;
    }
    if (e3.target !== e3.currentTarget) return;
    let t3 = wc(e3, f2.orientation, f2.dir);
    if (t3 !== void 0) {
      if (e3.metaKey || e3.ctrlKey || e3.altKey || e3.shiftKey) return;
      e3.preventDefault();
      let n3 = m2().filter((e4) => e4.focusable).map((e4) => e4.ref.current);
      if (t3 === `last`) n3.reverse();
      else if (t3 === `prev` || t3 === `next`) {
        t3 === `prev` && n3.reverse();
        let r3 = n3.indexOf(e3.currentTarget);
        n3 = f2.loop ? Ec(n3, r3 + 1) : n3.slice(r3 + 1);
      }
      setTimeout(() => Tc(n3));
    }
  }), children: typeof s2 == `function` ? s2({ isCurrentTabStop: p2, hasTabStop: _2 != null }) : s2 }) });
}, `RovingFocusGroupItem`)), Sc = { ArrowLeft: `prev`, ArrowUp: `prev`, ArrowRight: `next`, ArrowDown: `next`, PageUp: `first`, Home: `first`, PageDown: `last`, End: `last` };
function Cc(e2, t2) {
  return t2 === `rtl` ? e2 === `ArrowLeft` ? `ArrowRight` : e2 === `ArrowRight` ? `ArrowLeft` : e2 : e2;
}
sc(Cc, `getDirectionAwareKey`);
function wc(e2, t2, n2) {
  let r2 = Cc(e2.key, n2);
  if (!(t2 === `vertical` && [`ArrowLeft`, `ArrowRight`].includes(r2)) && !(t2 === `horizontal` && [`ArrowUp`, `ArrowDown`].includes(r2))) return Sc[r2];
}
sc(wc, `getFocusIntent`);
function Tc(e2, t2 = false) {
  let n2 = document.activeElement;
  for (let r2 of e2) if (r2 === n2 || (r2.focus({ preventScroll: t2 }), document.activeElement !== n2)) return;
}
sc(Tc, `focusFirst`);
function Ec(e2, t2) {
  return e2.map((n2, r2) => e2[(t2 + r2) % e2.length]);
}
sc(Ec, `wrapArray`);
var Dc = vc, Oc = xc, kc = Object.defineProperty, Ac = (e2, t2) => kc(e2, `name`, { value: t2, configurable: true }), jc = `Tabs`, [Mc, Nc] = E(jc, [hc]), Pc = hc(), [Fc, Ic] = Mc(jc), Lc = o.forwardRef(Ac(function(e2, t2) {
  let { __scopeTabs: n2, value: r2, onValueChange: i2, defaultValue: a2, orientation: o2 = `horizontal`, dir: s2, activationMode: c2 = `automatic`, ...l2 } = e2, u2 = Vo(s2), [d2, f2] = K({ prop: r2, onChange: i2, defaultProp: a2 ?? ``, caller: jc });
  return (0, S.jsx)(Fc, { scope: n2, baseId: W(), value: d2, onValueChange: f2, orientation: o2, dir: u2, activationMode: c2, children: (0, S.jsx)(z.div, { dir: u2, "data-orientation": o2, ...l2, ref: t2 }) });
}, `Tabs`)), Rc = `TabsList`, zc = o.forwardRef(Ac(function(e2, t2) {
  let { __scopeTabs: n2, loop: r2 = true, ...i2 } = e2, a2 = Ic(Rc, n2), o2 = Pc(n2);
  return (0, S.jsx)(Dc, { asChild: true, ...o2, orientation: a2.orientation, dir: a2.dir, loop: r2, children: (0, S.jsx)(z.div, { role: `tablist`, "aria-orientation": a2.orientation, ...i2, ref: t2 }) });
}, `TabsList`)), Bc = `TabsTrigger`, Vc = o.forwardRef(Ac(function(e2, t2) {
  let { __scopeTabs: n2, value: r2, disabled: i2 = false, ...a2 } = e2, o2 = Ic(Bc, n2), s2 = Pc(n2), c2 = Wc(o2.baseId, r2), l2 = Gc(o2.baseId, r2), d2 = r2 === o2.value;
  return (0, S.jsx)(Oc, { asChild: true, ...s2, focusable: !i2, active: d2, children: (0, S.jsx)(z.button, { type: `button`, role: `tab`, "aria-selected": d2, "aria-controls": l2, "data-state": d2 ? `active` : `inactive`, "data-disabled": i2 ? `` : void 0, disabled: i2, id: c2, ...a2, ref: t2, onMouseDown: u(e2.onMouseDown, (e3) => {
    !i2 && e3.button === 0 && e3.ctrlKey === false ? o2.onValueChange(r2) : e3.preventDefault();
  }), onKeyDown: u(e2.onKeyDown, (e3) => {
    i2 || e3.target !== e3.currentTarget || [` `, `Enter`].includes(e3.key) && o2.onValueChange(r2);
  }), onFocus: u(e2.onFocus, () => {
    let e3 = o2.activationMode !== `manual`;
    !d2 && !i2 && e3 && o2.onValueChange(r2);
  }) }) });
}, `TabsTrigger`)), Hc = `TabsContent`, Uc = o.forwardRef(Ac(function(e2, t2) {
  let { __scopeTabs: n2, value: r2, forceMount: i2, children: a2, ...s2 } = e2, c2 = Ic(Hc, n2), l2 = Wc(c2.baseId, r2), u2 = Gc(c2.baseId, r2), d2 = r2 === c2.value, f2 = o.useRef(d2);
  return o.useEffect(() => {
    let e3 = requestAnimationFrame(() => f2.current = false);
    return () => cancelAnimationFrame(e3);
  }, []), (0, S.jsx)(Ir, { present: i2 || d2, children: ({ present: n3 }) => (0, S.jsx)(z.div, { "data-state": d2 ? `active` : `inactive`, "data-orientation": c2.orientation, role: `tabpanel`, "aria-labelledby": l2, hidden: !n3, id: u2, tabIndex: 0, ...s2, ref: t2, style: { ...e2.style, animationDuration: f2.current ? `0s` : void 0 }, children: n3 && a2 }) });
}, `TabsContent`));
function Wc(e2, t2) {
  return `${e2}-trigger-${t2}`;
}
Ac(Wc, `makeTriggerId`);
function Gc(e2, t2) {
  return `${e2}-content-${t2}`;
}
Ac(Gc, `makeContentId`);
var Kc = Lc, qc = zc, Jc = Vc, Yc = Uc, Xc = Object.defineProperty, Zc = (e2, t2) => Xc(e2, `name`, { value: t2, configurable: true }), Qc = `Checkbox`, [$c, el] = E(Qc), [tl, nl] = $c(Qc);
function rl(e2) {
  let { __scopeCheckbox: t2, checked: n2, children: r2, defaultChecked: i2, disabled: a2, form: s2, name: c2, onCheckedChange: l2, required: u2, value: d2 = `on`, internal_do_not_use_render: f2 } = e2, [p2, m2] = K({ prop: n2, defaultProp: i2 ?? false, onChange: l2, caller: Qc }), [h2, g2] = o.useState(null), [_2, v2] = o.useState(null), y2 = o.useRef(false), [b2, x2] = o.useReducer((e3) => e3 + 1, 0), C2 = !h2 || !!s2 || !!h2.closest(`form`), w2 = { checked: p2, disabled: a2, setChecked: m2, control: h2, setControl: g2, name: c2, form: s2, value: d2, hasConsumerStoppedPropagationRef: y2, userInteractionCount: b2, onUserInteraction: x2, required: u2, defaultChecked: !fl(i2) && i2, isFormControl: C2, bubbleInput: _2, setBubbleInput: v2 };
  return (0, S.jsx)(tl, { scope: t2, ...w2, children: dl(f2) ? f2(w2) : r2 });
}
Zc(rl, `CheckboxProvider`);
var il = `CheckboxTrigger`, al = o.forwardRef(Zc(function({ __scopeCheckbox: e2, onKeyDown: t2, onClick: n2, ...r2 }, i2) {
  let { control: a2, value: s2, disabled: c2, checked: l2, required: d2, setControl: f2, setChecked: p2, hasConsumerStoppedPropagationRef: m2, onUserInteraction: h2, isFormControl: g2, bubbleInput: _2 } = nl(il, e2), v2 = y(i2, f2), b2 = o.useRef(l2);
  return o.useEffect(() => {
    let e3 = a2 == null ? void 0 : a2.form;
    if (e3) {
      let t3 = Zc(() => p2(b2.current), `reset`);
      return e3.addEventListener(`reset`, t3), () => e3.removeEventListener(`reset`, t3);
    }
  }, [a2, p2]), (0, S.jsx)(z.button, { type: `button`, role: `checkbox`, "aria-checked": fl(l2) ? `mixed` : l2, "aria-required": d2, "data-state": pl(l2), "data-disabled": c2 ? `` : void 0, disabled: c2, value: s2, ...r2, ref: v2, onKeyDown: u(t2, (e3) => {
    e3.key === `Enter` && e3.preventDefault();
  }), onClick: u(n2, (e3) => {
    h2(), p2((e4) => fl(e4) ? true : !e4), _2 && g2 && (m2.current = e3.isPropagationStopped(), m2.current || e3.stopPropagation());
  }) });
}, `CheckboxTrigger`)), ol = o.forwardRef(Zc(function(e2, t2) {
  let { __scopeCheckbox: n2, name: r2, checked: i2, defaultChecked: a2, required: o2, disabled: s2, value: c2, onCheckedChange: l2, form: u2, ...d2 } = e2;
  return (0, S.jsx)(rl, { __scopeCheckbox: n2, checked: i2, defaultChecked: a2, disabled: s2, required: o2, onCheckedChange: l2, name: r2, form: u2, value: c2, internal_do_not_use_render: ({ isFormControl: e3 }) => (0, S.jsxs)(S.Fragment, { children: [(0, S.jsx)(al, { ...d2, ref: t2, __scopeCheckbox: n2 }), e3 && (0, S.jsx)(ul, { __scopeCheckbox: n2 })] }) });
}, `Checkbox`)), sl = `CheckboxIndicator`, cl = o.forwardRef(Zc(function(e2, t2) {
  let { __scopeCheckbox: n2, forceMount: r2, ...i2 } = e2, a2 = nl(sl, n2);
  return (0, S.jsx)(Ir, { present: r2 || fl(a2.checked) || a2.checked === true, children: (0, S.jsx)(z.span, { "data-state": pl(a2.checked), "data-disabled": a2.disabled ? `` : void 0, ...i2, ref: t2, style: { pointerEvents: `none`, ...e2.style } }) });
}, `CheckboxIndicator`)), ll = `CheckboxBubbleInput`, ul = o.forwardRef(Zc(function({ __scopeCheckbox: e2, onClick: t2, ...n2 }, r2) {
  let { control: i2, hasConsumerStoppedPropagationRef: a2, userInteractionCount: s2, checked: c2, defaultChecked: l2, required: d2, disabled: f2, name: p2, value: m2, form: h2, bubbleInput: g2, setBubbleInput: _2 } = nl(ll, e2), v2 = y(r2, _2), b2 = ur(i2), x2 = o.useRef(false), C2 = o.useRef(c2), w2 = o.useRef(s2);
  o.useEffect(() => {
    let e3 = g2;
    if (!e3) return;
    let t3 = window.HTMLInputElement.prototype, n3 = Object.getOwnPropertyDescriptor(t3, `checked`).set, r3 = s2 !== w2.current;
    w2.current = s2;
    let i3 = C2.current !== c2;
    C2.current = c2;
    let o2 = !(r3 && a2.current);
    if (i3 && n3) {
      x2.current = !r3;
      let t4 = new Event(`click`, { bubbles: o2 });
      e3.indeterminate = fl(c2), n3.call(e3, !fl(c2) && c2), e3.dispatchEvent(t4), x2.current = false;
    }
  }, [g2, c2, a2, s2]);
  let T2 = o.useRef(!fl(c2) && c2);
  return (0, S.jsx)(z.input, { type: `checkbox`, "aria-hidden": true, defaultChecked: l2 ?? T2.current, required: d2, disabled: f2, name: p2, value: m2, form: h2, ...n2, tabIndex: -1, ref: v2, onClick: u(t2, (e3) => {
    x2.current && e3.stopPropagation();
  }), style: { ...n2.style, ...b2, position: `absolute`, pointerEvents: `none`, opacity: 0, margin: 0, transform: `translateX(-100%)` } });
}, `CheckboxBubbleInput`));
function dl(e2) {
  return typeof e2 == `function`;
}
Zc(dl, `isFunction`);
function fl(e2) {
  return e2 === `indeterminate`;
}
Zc(fl, `isIndeterminate`);
function pl(e2) {
  return fl(e2) ? `indeterminate` : e2 ? `checked` : `unchecked`;
}
Zc(pl, `getState`);
var ml = Object.defineProperty, hl = (e2, t2) => ml(e2, `name`, { value: t2, configurable: true }), gl = `horizontal`, _l = [`horizontal`, `vertical`], vl = o.forwardRef(hl(function(e2, t2) {
  let { decorative: n2, orientation: r2 = gl, ...i2 } = e2, a2 = yl(r2) ? r2 : gl, o2 = n2 ? { role: `none` } : { "aria-orientation": a2 === `vertical` ? a2 : void 0, role: `separator` };
  return (0, S.jsx)(z.div, { "data-orientation": a2, ...o2, ...i2, ref: t2 });
}, `Separator`));
function yl(e2) {
  return _l.includes(e2);
}
hl(yl, `isValidOrientation`);
var bl = vl, xl = Object.defineProperty, Sl = (e2, t2) => xl(e2, `name`, { value: t2, configurable: true }), [Cl, wl] = E(`AlertDialog`, [Ya]), Tl = Ya(), El = Sl((e2) => {
  let { __scopeAlertDialog: t2, ...n2 } = e2, r2 = Tl(t2);
  return (0, S.jsx)(Za, { ...r2, ...n2, modal: true });
}, `AlertDialog`), Dl = o.forwardRef(Sl(function(e2, t2) {
  let { __scopeAlertDialog: n2, ...r2 } = e2, i2 = Tl(n2);
  return (0, S.jsx)($a, { ...i2, ...r2, ref: t2 });
}, `AlertDialogTrigger`)), Ol = Sl((e2) => {
  let { __scopeAlertDialog: t2, ...n2 } = e2, r2 = Tl(t2);
  return (0, S.jsx)(ro, { ...r2, ...n2 });
}, `AlertDialogPortal`), kl = o.forwardRef(Sl(function(e2, t2) {
  let { __scopeAlertDialog: n2, ...r2 } = e2, i2 = Tl(n2);
  return (0, S.jsx)(ao, { ...i2, ...r2, ref: t2 });
}, `AlertDialogOverlay`)), [Al, jl] = Cl(`AlertDialogContent`), Ml = o.forwardRef(Sl(function(e2, t2) {
  let { __scopeAlertDialog: n2, children: r2, ...i2 } = e2, a2 = Tl(n2), s2 = y(t2, o.useRef(null)), c2 = o.useRef(null);
  return (0, S.jsx)(Al, { scope: n2, cancelRef: c2, children: (0, S.jsx)(lo, { role: `alertdialog`, ...a2, ...i2, ref: s2, onOpenAutoFocus: u(i2.onOpenAutoFocus, (e3) => {
    var _a3;
    e3.preventDefault(), (_a3 = c2.current) == null ? void 0 : _a3.focus({ preventScroll: true });
  }), onPointerDownOutside: (e3) => e3.preventDefault(), onInteractOutside: (e3) => e3.preventDefault(), children: r2 }) });
}, `AlertDialogContent`)), Nl = o.forwardRef(Sl(function(e2, t2) {
  let { __scopeAlertDialog: n2, ...r2 } = e2, i2 = Tl(n2);
  return (0, S.jsx)(ho, { ...i2, ...r2, ref: t2 });
}, `AlertDialogTitle`)), Pl = o.forwardRef(Sl(function(e2, t2) {
  let { __scopeAlertDialog: n2, ...r2 } = e2, i2 = Tl(n2);
  return (0, S.jsx)(_o, { ...i2, ...r2, ref: t2 });
}, `AlertDialogDescription`)), Fl = o.forwardRef(Sl(function(e2, t2) {
  let { __scopeAlertDialog: n2, ...r2 } = e2, i2 = Tl(n2);
  return (0, S.jsx)(yo, { ...i2, ...r2, ref: t2 });
}, `AlertDialogAction`)), Il = `AlertDialogCancel`, Ll = o.forwardRef(Sl(function(e2, t2) {
  let { __scopeAlertDialog: n2, ...r2 } = e2, { cancelRef: i2 } = jl(Il, n2), a2 = Tl(n2), o2 = y(t2, i2);
  return (0, S.jsx)(yo, { ...a2, ...r2, ref: o2 });
}, `AlertDialogCancel`)), Rl = El, zl = Dl, Bl = Ol, Vl = kl, Hl = Ml, Ul = Fl, Wl = Ll, Gl = Nl, Kl = Pl, ql = Object.defineProperty, Q = (e2, t2) => ql(e2, `name`, { value: t2, configurable: true }), Jl = [`PageUp`, `PageDown`], Yl = [`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`], Xl = { "from-left": [`Home`, `PageDown`, `ArrowDown`, `ArrowLeft`], "from-right": [`Home`, `PageDown`, `ArrowDown`, `ArrowRight`], "from-bottom": [`Home`, `PageDown`, `ArrowDown`, `ArrowLeft`], "from-top": [`Home`, `PageDown`, `ArrowUp`, `ArrowLeft`] }, Zl = `Slider`, [Ql, $l, eu] = Do(Zl), [tu, nu] = E(Zl, [eu]), [ru, iu] = tu(Zl), au = o.forwardRef(Q(function(e2, t2) {
  let { name: n2, min: r2 = 0, max: i2 = 100, step: a2 = 1, orientation: s2 = `horizontal`, disabled: c2 = false, minStepsBetweenThumbs: l2 = 0, defaultValue: d2 = [r2], value: f2, onValueChange: p2 = Q(() => {
  }, `onValueChange`), onValueCommit: m2 = Q(() => {
  }, `onValueCommit`), inverted: h2 = false, form: g2, ..._2 } = e2, v2 = o.useRef(/* @__PURE__ */ new Set()), b2 = o.useRef(0), x2 = o.useRef(false), C2 = s2 === `horizontal` ? cu : lu, [w2, T2] = o.useState(null), E2 = y(t2, T2), [D2 = [], O2] = K({ prop: f2, defaultProp: d2, onChange: Q((e3) => {
    var _a3;
    (_a3 = [...v2.current][b2.current]) == null ? void 0 : _a3.focus({ preventScroll: true, focusVisible: x2.current }), x2.current = false, p2(e3);
  }, `onChange`) }), k2 = o.useRef(D2), A2 = o.useRef(D2);
  o.useEffect(() => {
    let e3 = g2 ? w2 == null ? void 0 : w2.ownerDocument.getElementById(g2) : w2 == null ? void 0 : w2.closest(`form`);
    if (e3 instanceof HTMLFormElement) {
      let t3 = Q(() => O2(A2.current), `reset`);
      return e3.addEventListener(`reset`, t3), () => e3.removeEventListener(`reset`, t3);
    }
  }, [w2, g2, O2]);
  function j2(e3) {
    P2(e3, Du(D2, e3));
  }
  Q(j2, `handleSlideStart`);
  function M2(e3) {
    P2(e3, b2.current);
  }
  Q(M2, `handleSlideMove`);
  function N2() {
    String(D2) !== String(k2.current) && m2(D2);
  }
  Q(N2, `handleSlideEnd`);
  function P2(e3, t3, { commit: n3 } = { commit: false }) {
    let o2 = Mu(a2), s3 = To(Nu(Math.round((e3 - r2) / a2) * a2 + r2, o2), [r2, i2]);
    O2((e4 = []) => {
      let r3 = wu(e4, s3, t3);
      if (Au(r3, l2 * a2)) {
        b2.current = r3.indexOf(s3);
        let t4 = String(r3) !== String(e4);
        return t4 && n3 && m2(r3), t4 ? r3 : e4;
      }
      return e4;
    });
  }
  return Q(P2, `updateValues`), (0, S.jsx)(ru, { scope: e2.__scopeSlider, name: n2, disabled: c2, min: r2, max: i2, valueIndexToChangeRef: b2, thumbs: v2.current, values: D2, orientation: s2, form: g2, children: (0, S.jsx)(Ql.Provider, { scope: e2.__scopeSlider, children: (0, S.jsx)(Ql.Slot, { scope: e2.__scopeSlider, children: (0, S.jsx)(C2, { "aria-disabled": c2, "data-disabled": c2 ? `` : void 0, ..._2, ref: E2, onPointerDown: u(_2.onPointerDown, () => {
    c2 || (k2.current = D2, x2.current = false);
  }), min: r2, max: i2, inverted: h2, onSlideStart: c2 ? void 0 : j2, onSlideMove: c2 ? void 0 : M2, onSlideEnd: c2 ? void 0 : N2, onHomeKeyDown: () => {
    c2 || (x2.current = true, P2(r2, 0, { commit: true }));
  }, onEndKeyDown: () => {
    c2 || (x2.current = true, P2(i2, D2.length - 1, { commit: true }));
  }, onStepKeyDown: ({ event: e3, direction: t3 }) => {
    if (!c2) {
      x2.current = true;
      let n3 = Jl.includes(e3.key) || e3.shiftKey && Yl.includes(e3.key) ? 10 : 1, i3 = b2.current, o2 = D2[i3];
      P2(Pu(o2, { min: r2, step: a2, direction: t3, multiplier: n3 }), i3, { commit: true });
    }
  } }) }) }) });
}, `Slider`)), [ou, su] = tu(Zl, { startEdge: `left`, endEdge: `right`, size: `width`, direction: 1 }), cu = o.forwardRef(Q(function(e2, t2) {
  let { min: n2, max: r2, dir: i2, inverted: a2, onSlideStart: s2, onSlideMove: c2, onSlideEnd: l2, onStepKeyDown: u2, ...d2 } = e2, [f2, p2] = o.useState(null), m2 = y(t2, p2), h2 = o.useRef(void 0), g2 = Vo(i2), _2 = g2 === `ltr`, v2 = _2 && !a2 || !_2 && a2;
  function b2(e3) {
    let t3 = h2.current || f2.getBoundingClientRect(), i3 = ju([0, t3.width], v2 ? [n2, r2] : [r2, n2]);
    return h2.current = t3, i3(e3 - t3.left);
  }
  return Q(b2, `getValueFromPointer`), (0, S.jsx)(ou, { scope: e2.__scopeSlider, startEdge: v2 ? `left` : `right`, endEdge: v2 ? `right` : `left`, direction: v2 ? 1 : -1, size: `width`, children: (0, S.jsx)(uu, { dir: g2, "data-orientation": `horizontal`, ...d2, ref: m2, style: { ...d2.style, "--radix-slider-thumb-transform": `translateX(-50%)` }, onSlideStart: (e3) => {
    let t3 = b2(e3.clientX);
    s2 == null ? void 0 : s2(t3);
  }, onSlideMove: (e3) => {
    let t3 = b2(e3.clientX);
    c2 == null ? void 0 : c2(t3);
  }, onSlideEnd: () => {
    h2.current = void 0, l2 == null ? void 0 : l2();
  }, onStepKeyDown: (e3) => {
    let t3 = Xl[v2 ? `from-left` : `from-right`].includes(e3.key);
    u2 == null ? void 0 : u2({ event: e3, direction: t3 ? -1 : 1 });
  } }) });
}, `SliderHorizontal`)), lu = o.forwardRef(Q(function(e2, t2) {
  let { min: n2, max: r2, inverted: i2, onSlideStart: a2, onSlideMove: s2, onSlideEnd: c2, onStepKeyDown: l2, ...u2 } = e2, d2 = o.useRef(null), f2 = y(t2, d2), p2 = o.useRef(void 0), m2 = !i2;
  function h2(e3) {
    let t3 = p2.current || d2.current.getBoundingClientRect(), i3 = ju([0, t3.height], m2 ? [r2, n2] : [n2, r2]);
    return p2.current = t3, i3(e3 - t3.top);
  }
  return Q(h2, `getValueFromPointer`), (0, S.jsx)(ou, { scope: e2.__scopeSlider, startEdge: m2 ? `bottom` : `top`, endEdge: m2 ? `top` : `bottom`, size: `height`, direction: m2 ? 1 : -1, children: (0, S.jsx)(uu, { "data-orientation": `vertical`, ...u2, ref: f2, style: { ...u2.style, "--radix-slider-thumb-transform": `translateY(50%)` }, onSlideStart: (e3) => {
    let t3 = h2(e3.clientY);
    a2 == null ? void 0 : a2(t3);
  }, onSlideMove: (e3) => {
    let t3 = h2(e3.clientY);
    s2 == null ? void 0 : s2(t3);
  }, onSlideEnd: () => {
    p2.current = void 0, c2 == null ? void 0 : c2();
  }, onStepKeyDown: (e3) => {
    let t3 = Xl[m2 ? `from-bottom` : `from-top`].includes(e3.key);
    l2 == null ? void 0 : l2({ event: e3, direction: t3 ? -1 : 1 });
  } }) });
}, `SliderVertical`)), uu = o.forwardRef(Q(function(e2, t2) {
  let { __scopeSlider: n2, onSlideStart: r2, onSlideMove: i2, onSlideEnd: a2, onHomeKeyDown: o2, onEndKeyDown: s2, onStepKeyDown: c2, ...l2 } = e2, d2 = iu(Zl, n2);
  return (0, S.jsx)(z.span, { ...l2, ref: t2, onKeyDown: u(e2.onKeyDown, (e3) => {
    e3.key === `Home` ? (o2(e3), e3.preventDefault()) : e3.key === `End` ? (s2(e3), e3.preventDefault()) : Jl.concat(Yl).includes(e3.key) && (c2(e3), e3.preventDefault());
  }), onPointerDown: u(e2.onPointerDown, (e3) => {
    let t3 = e3.target;
    t3.setPointerCapture(e3.pointerId), e3.preventDefault(), d2.thumbs.has(t3) ? t3.focus({ preventScroll: true, focusVisible: false }) : r2(e3);
  }), onPointerMove: u(e2.onPointerMove, (e3) => {
    e3.target.hasPointerCapture(e3.pointerId) && i2(e3);
  }), onPointerUp: u(e2.onPointerUp, (e3) => {
    let t3 = e3.target;
    t3.hasPointerCapture(e3.pointerId) && (t3.releasePointerCapture(e3.pointerId), a2(e3));
  }) });
}, `SliderImpl`)), du = `SliderTrack`, fu = o.forwardRef(Q(function(e2, t2) {
  let { __scopeSlider: n2, ...r2 } = e2, i2 = iu(du, n2);
  return (0, S.jsx)(z.span, { "data-disabled": i2.disabled ? `` : void 0, "data-orientation": i2.orientation, ...r2, ref: t2 });
}, `SliderTrack`)), pu = `SliderRange`, mu = o.forwardRef(Q(function(e2, t2) {
  let { __scopeSlider: n2, ...r2 } = e2, i2 = iu(pu, n2), a2 = su(pu, n2), s2 = y(t2, o.useRef(null)), c2 = i2.values.length, l2 = i2.values.map((e3) => Tu(e3, i2.min, i2.max)), u2 = c2 > 1 ? Math.min(...l2) : 0, d2 = 100 - Math.max(...l2);
  return (0, S.jsx)(z.span, { "data-orientation": i2.orientation, "data-disabled": i2.disabled ? `` : void 0, ...r2, ref: s2, style: { ...e2.style, [a2.startEdge]: u2 + `%`, [a2.endEdge]: d2 + `%` } });
}, `SliderRange`)), [hu, gu] = tu(`SliderThumb`), _u = `SliderThumbProvider`;
function vu(e2) {
  let { __scopeSlider: t2, name: n2, children: r2, internal_do_not_use_render: i2 } = e2, a2 = iu(_u, t2), s2 = $l(t2), [c2, l2] = o.useState(null), u2 = o.useMemo(() => c2 ? s2().findIndex((e3) => e3.ref.current === c2) : -1, [s2, c2]), d2 = ur(c2), f2 = !c2 || !!a2.form || !!c2.closest(`form`), p2 = a2.values[u2], m2 = n2 ?? (a2.name ? a2.name + (a2.values.length > 1 ? `[]` : ``) : void 0), h2 = p2 === void 0 ? 0 : Tu(p2, a2.min, a2.max);
  o.useEffect(() => {
    if (c2) return a2.thumbs.add(c2), () => {
      a2.thumbs.delete(c2);
    };
  }, [c2, a2.thumbs]);
  let g2 = { value: p2, name: m2, form: a2.form, isFormControl: f2, index: u2, thumb: c2, onThumbChange: l2, percent: h2, size: d2 };
  return (0, S.jsx)(hu, { scope: t2, ...g2, children: Fu(i2) ? i2(g2) : r2 });
}
Q(vu, `SliderThumbProvider`);
var yu = `SliderThumbTrigger`, bu = o.forwardRef(Q(function(e2, t2) {
  let { __scopeSlider: n2, ...r2 } = e2, i2 = iu(yu, n2), a2 = su(yu, n2), { index: o2, value: s2, percent: c2, size: l2, onThumbChange: d2 } = gu(yu, n2), f2 = y(t2, d2), p2 = Eu(o2, i2.values.length), m2 = l2 == null ? void 0 : l2[a2.size], h2 = m2 ? Ou(m2, c2, a2.direction) : 0;
  return (0, S.jsx)(`span`, { style: { transform: `var(--radix-slider-thumb-transform)`, position: `absolute`, [a2.startEdge]: `calc(${c2}% + ${h2}px)` }, children: (0, S.jsx)(Ql.ItemSlot, { scope: n2, children: (0, S.jsx)(z.span, { role: `slider`, "aria-label": e2[`aria-label`] || p2, "aria-valuemin": i2.min, "aria-valuenow": s2, "aria-valuemax": i2.max, "aria-orientation": i2.orientation, "data-orientation": i2.orientation, "data-disabled": i2.disabled ? `` : void 0, tabIndex: i2.disabled ? void 0 : 0, ...r2, ref: f2, style: s2 === void 0 ? { display: `none` } : e2.style, onFocus: u(e2.onFocus, () => {
    i2.valueIndexToChangeRef.current = o2;
  }) }) }) });
}, `SliderThumbTrigger`)), xu = o.forwardRef(Q(function(e2, t2) {
  let { __scopeSlider: n2, name: r2, ...i2 } = e2;
  return (0, S.jsx)(vu, { __scopeSlider: n2, name: r2, internal_do_not_use_render: ({ index: e3, isFormControl: r3 }) => (0, S.jsxs)(S.Fragment, { children: [(0, S.jsx)(bu, { ...i2, ref: t2, __scopeSlider: n2 }), r3 ? (0, S.jsx)(Cu, { __scopeSlider: n2 }, e3) : null] }) });
}, `SliderThumb`)), Su = `SliderBubbleInput`, Cu = o.forwardRef(Q(function({ __scopeSlider: e2, ...t2 }, n2) {
  let { value: r2, name: i2, form: a2 } = gu(Su, e2), s2 = o.useRef(null), c2 = y(s2, n2), l2 = Wo(r2);
  return o.useEffect(() => {
    let e3 = s2.current;
    if (!e3) return;
    let t3 = window.HTMLInputElement.prototype, n3 = Object.getOwnPropertyDescriptor(t3, `value`).set;
    if (l2 !== r2 && n3) {
      let t4 = new Event(`input`, { bubbles: true });
      n3.call(e3, r2), e3.dispatchEvent(t4);
    }
  }, [l2, r2]), (0, S.jsx)(z.input, { style: { display: `none` }, name: i2, form: a2, ...t2, ref: c2, defaultValue: r2 });
}, `SliderBubbleInput`));
function wu(e2 = [], t2, n2) {
  let r2 = [...e2];
  return r2[n2] = t2, r2.sort((e3, t3) => e3 - t3);
}
Q(wu, `getNextSortedValues`);
function Tu(e2, t2, n2) {
  return To(100 / (n2 - t2) * (e2 - t2), [0, 100]);
}
Q(Tu, `convertValueToPercentage`);
function Eu(e2, t2) {
  if (t2 > 2) return `Value ${e2 + 1} of ${t2}`;
  if (t2 === 2) return [`Minimum`, `Maximum`][e2];
}
Q(Eu, `getLabel`);
function Du(e2, t2) {
  if (e2.length === 1) return 0;
  let n2 = e2.map((e3) => Math.abs(e3 - t2)), r2 = Math.min(...n2);
  return n2.indexOf(r2);
}
Q(Du, `getClosestValueIndex`);
function Ou(e2, t2, n2) {
  let r2 = e2 / 2;
  return (r2 - ju([0, 50], [0, r2])(t2) * n2) * n2;
}
Q(Ou, `getThumbInBoundsOffset`);
function ku(e2) {
  return e2.slice(0, -1).map((t2, n2) => e2[n2 + 1] - t2);
}
Q(ku, `getStepsBetweenValues`);
function Au(e2, t2) {
  if (t2 > 0) {
    let n2 = ku(e2);
    return Math.min(...n2) >= t2;
  }
  return true;
}
Q(Au, `hasMinStepsBetweenValues`);
function ju(e2, t2) {
  return (n2) => {
    if (e2[0] === e2[1] || t2[0] === t2[1]) return t2[0];
    let r2 = (t2[1] - t2[0]) / (e2[1] - e2[0]);
    return t2[0] + r2 * (n2 - e2[0]);
  };
}
Q(ju, `linearScale`);
function Mu(e2) {
  if (!Number.isFinite(e2)) return 0;
  let t2 = e2.toString();
  if (t2.includes(`e`)) {
    let [e3, n3] = t2.split(`e`), r2 = e3.split(`.`)[1] || ``, i2 = Number(n3);
    return Math.max(0, r2.length - i2);
  }
  let n2 = t2.split(`.`)[1];
  return n2 ? n2.length : 0;
}
Q(Mu, `getDecimalCount`);
function Nu(e2, t2) {
  let n2 = 10 ** t2;
  return Math.round(e2 * n2) / n2;
}
Q(Nu, `roundValue`);
function Pu(e2, { min: t2, step: n2, direction: r2, multiplier: i2 }) {
  let a2 = Mu(n2), o2 = (e2 - t2) / n2, s2 = Math.round(o2), c2 = Nu(s2 * n2 + t2, a2) === Nu(e2, a2), l2;
  return l2 = c2 ? s2 + i2 * r2 : r2 > 0 ? Math.ceil(o2) : Math.floor(o2), Nu(l2 * n2 + t2, a2);
}
Q(Pu, `getNextStepValue`);
function Fu(e2) {
  return typeof e2 == `function`;
}
Q(Fu, `isFunction`);
var Iu = Object.defineProperty, $ = (e2, t2) => Iu(e2, `name`, { value: t2, configurable: true }), Lu = [`Enter`, ` `], Ru = [`ArrowDown`, `PageUp`, `Home`], zu = [`ArrowUp`, `PageDown`, `End`], Bu = [...Ru, ...zu];
[...Lu], [...Lu];
var Vu = `Menu`, [Hu, Uu, Wu] = Do(Vu), [Gu, Ku] = E(Vu, [Wu, hr, hc]), qu = hr(), Ju = hc(), [Yu, Xu] = Gu(Vu), [Zu, Qu] = Gu(Vu), $u = $((e2) => {
  let { __scopeMenu: t2, open: n2 = false, children: r2, dir: i2, onOpenChange: a2, modal: s2 = true } = e2, c2 = qu(t2), [l2, u2] = o.useState(null), d2 = o.useRef(false), f2 = B(a2), p2 = Vo(i2);
  return o.useEffect(() => {
    let e3 = $(() => {
      d2.current = true, document.addEventListener(`pointerdown`, t3, { capture: true, once: true }), document.addEventListener(`pointermove`, t3, { capture: true, once: true });
    }, `handleKeyDown`), t3 = $(() => d2.current = false, `handlePointer`);
    return document.addEventListener(`keydown`, e3, { capture: true }), () => {
      document.removeEventListener(`keydown`, e3, { capture: true }), document.removeEventListener(`pointerdown`, t3, { capture: true }), document.removeEventListener(`pointermove`, t3, { capture: true });
    };
  }, []), o.useEffect(() => {
    if (!n2) return;
    let e3 = $(() => f2(false), `handleBlur`);
    return window.addEventListener(`blur`, e3), () => window.removeEventListener(`blur`, e3);
  }, [n2, f2]), (0, S.jsx)(Or, { ...c2, children: (0, S.jsx)(Yu, { scope: t2, open: n2, onOpenChange: f2, content: l2, onContentChange: u2, children: (0, S.jsx)(Zu, { scope: t2, onClose: o.useCallback(() => f2(false), [f2]), isUsingKeyboardRef: d2, dir: p2, modal: s2, children: r2 }) }) });
}, `Menu`), ed = o.forwardRef($(function(e2, t2) {
  let { __scopeMenu: n2, ...r2 } = e2, i2 = qu(n2);
  return (0, S.jsx)(kr, { ...i2, ...r2, ref: t2 });
}, `MenuAnchor`)), td = `MenuPortal`, [nd, rd] = Gu(td, { forceMount: void 0 }), id = $((e2) => {
  let { __scopeMenu: t2, forceMount: n2, children: r2, container: i2 } = e2, a2 = Xu(td, t2);
  return (0, S.jsx)(nd, { scope: t2, forceMount: n2, children: (0, S.jsx)(Ir, { present: n2 || a2.open, children: (0, S.jsx)(Mr, { asChild: true, container: i2, children: r2 }) }) });
}, `MenuPortal`), ad = `MenuContent`, [od, sd] = Gu(ad), cd = o.forwardRef($(function(e2, t2) {
  let n2 = rd(ad, e2.__scopeMenu), { forceMount: r2 = n2.forceMount, ...i2 } = e2, a2 = Xu(ad, e2.__scopeMenu), o2 = Qu(ad, e2.__scopeMenu);
  return (0, S.jsx)(Hu.Provider, { scope: e2.__scopeMenu, children: (0, S.jsx)(Ir, { present: r2 || a2.open, children: (0, S.jsx)(Hu.Slot, { scope: e2.__scopeMenu, children: o2.modal ? (0, S.jsx)(ld, { ...i2, ref: t2 }) : (0, S.jsx)(ud, { ...i2, ref: t2 }) }) }) });
}, `MenuContent`)), ld = o.forwardRef($(function(e2, t2) {
  let n2 = Xu(ad, e2.__scopeMenu), r2 = o.useRef(null), i2 = y(t2, r2);
  return o.useEffect(() => {
    let e3 = r2.current;
    if (e3) return ci(e3);
  }, []), (0, S.jsx)(fd, { ...e2, ref: i2, trapFocus: n2.open, disableOutsidePointerEvents: n2.open, disableOutsideScroll: true, onFocusOutside: u(e2.onFocusOutside, (e3) => e3.preventDefault(), { checkForDefaultPrevented: false }), onDismiss: () => n2.onOpenChange(false) });
}, `MenuRootContentModal`)), ud = o.forwardRef($(function(e2, t2) {
  let n2 = Xu(ad, e2.__scopeMenu);
  return (0, S.jsx)(fd, { ...e2, ref: t2, trapFocus: false, disableOutsidePointerEvents: false, disableOutsideScroll: false, onDismiss: () => n2.onOpenChange(false) });
}, `MenuRootContentNonModal`)), dd = j(`MenuContent.ScrollLock`), fd = o.forwardRef($(function(e2, t2) {
  let { __scopeMenu: n2, loop: r2 = false, trapFocus: i2, onOpenAutoFocus: a2, onCloseAutoFocus: s2, disableOutsidePointerEvents: c2, onEntryFocus: l2, onEscapeKeyDown: d2, onPointerDownOutside: f2, onFocusOutside: p2, onInteractOutside: m2, onDismiss: h2, disableOutsideScroll: g2, ..._2 } = e2, v2 = Xu(ad, n2), b2 = Qu(ad, n2), x2 = qu(n2), C2 = Ju(n2), w2 = Uu(n2), [T2, E2] = o.useState(null), D2 = o.useRef(null), O2 = y(t2, D2, v2.onContentChange), k2 = o.useRef(0), A2 = o.useRef(``), j2 = o.useRef(0), M2 = o.useRef(null), N2 = o.useRef(`right`), P2 = o.useRef(0), F2 = g2 ? ya : o.Fragment, I2 = g2 ? { as: dd, allowPinchZoom: true } : void 0, L2 = $((e3) => {
    var _a3, _b;
    let t3 = A2.current + e3, n3 = w2().filter((e4) => !e4.disabled), r3 = document.activeElement, i3 = (_a3 = n3.find((e4) => e4.ref.current === r3)) == null ? void 0 : _a3.textValue, a3 = kd(n3.map((e4) => e4.textValue), t3, i3), o2 = (_b = n3.find((e4) => e4.textValue === a3)) == null ? void 0 : _b.ref.current;
    $(function e4(t4) {
      A2.current = t4, window.clearTimeout(k2.current), t4 !== `` && (k2.current = window.setTimeout(() => e4(``), 1e3));
    }, `updateSearch`)(t3), o2 && setTimeout(() => o2.focus());
  }, `handleTypeaheadSearch`);
  o.useEffect(() => () => window.clearTimeout(k2.current), []), ke();
  let R2 = o.useCallback((e3) => {
    var _a3, _b;
    return N2.current === ((_a3 = M2.current) == null ? void 0 : _a3.side) && jd(e3, (_b = M2.current) == null ? void 0 : _b.area);
  }, []);
  return (0, S.jsx)(od, { scope: n2, searchRef: A2, onItemEnter: o.useCallback((e3) => {
    R2(e3) && e3.preventDefault();
  }, [R2]), onItemLeave: o.useCallback((e3) => {
    var _a3;
    R2(e3) || ((_a3 = D2.current) == null ? void 0 : _a3.focus(), E2(null));
  }, [R2]), onTriggerLeave: o.useCallback((e3) => {
    R2(e3) && e3.preventDefault();
  }, [R2]), pointerGraceTimerRef: j2, onPointerGraceIntentChange: o.useCallback((e3) => {
    M2.current = e3;
  }, []), children: (0, S.jsx)(F2, { ...I2, children: (0, S.jsx)(Fe, { asChild: true, trapped: i2, onMountAutoFocus: u(a2, (e3) => {
    var _a3;
    e3.preventDefault(), (_a3 = D2.current) == null ? void 0 : _a3.focus({ preventScroll: true });
  }), onUnmountAutoFocus: s2, children: (0, S.jsx)(_e, { asChild: true, disableOutsidePointerEvents: c2, onEscapeKeyDown: d2, onPointerDownOutside: f2, onFocusOutside: p2, onInteractOutside: m2, onDismiss: h2, children: (0, S.jsx)(Dc, { asChild: true, ...C2, dir: b2.dir, orientation: `vertical`, loop: r2, currentTabStopId: T2, onCurrentTabStopIdChange: E2, onEntryFocus: u(l2, (e3) => {
    b2.isUsingKeyboardRef.current || e3.preventDefault();
  }), preventScrollOnEntryFocus: true, children: (0, S.jsx)(Ar, { role: `menu`, "aria-orientation": `vertical`, "data-state": wd(v2.open), "data-radix-menu-content": ``, dir: b2.dir, ...x2, ..._2, ref: O2, style: { outline: `none`, ..._2.style }, onKeyDown: u(_2.onKeyDown, (e3) => {
    let t3 = e3.target.closest(`[data-radix-menu-content]`) === e3.currentTarget, n3 = e3.ctrlKey || e3.altKey || e3.metaKey, r3 = e3.key.length === 1;
    t3 && (e3.key === `Tab` && e3.preventDefault(), !n3 && r3 && L2(e3.key));
    let i3 = D2.current;
    if (e3.target !== i3 || !Bu.includes(e3.key)) return;
    e3.preventDefault();
    let a3 = w2().filter((e4) => !e4.disabled).map((e4) => e4.ref.current);
    zu.includes(e3.key) && a3.reverse(), Dd(a3);
  }), onBlur: u(e2.onBlur, (e3) => {
    e3.currentTarget.contains(e3.target) || (window.clearTimeout(k2.current), A2.current = ``);
  }), onPointerMove: u(e2.onPointerMove, Md((e3) => {
    let t3 = e3.target, n3 = P2.current !== e3.clientX;
    if (e3.currentTarget.contains(t3) && n3) {
      let t4 = e3.clientX > P2.current ? `right` : `left`;
      N2.current = t4, P2.current = e3.clientX;
    }
  })) }) }) }) }) }) });
}, `MenuContentImpl`)), pd = `MenuItem`, md = `menu.itemSelect`, hd = o.forwardRef($(function(e2, t2) {
  let { disabled: n2 = false, onSelect: r2, ...i2 } = e2, a2 = o.useRef(null), s2 = Qu(pd, e2.__scopeMenu), c2 = sd(pd, e2.__scopeMenu), l2 = y(t2, a2), d2 = o.useRef(false), f2 = $(() => {
    let e3 = a2.current;
    if (!n2 && e3) {
      let t3 = new CustomEvent(md, { bubbles: true, cancelable: true });
      e3.addEventListener(md, (e4) => r2 == null ? void 0 : r2(e4), { once: true }), ce(e3, t3), t3.defaultPrevented ? d2.current = false : s2.onClose();
    }
  }, `handleSelect`);
  return (0, S.jsx)(gd, { ...i2, ref: l2, disabled: n2, onClick: u(e2.onClick, f2), onPointerDown: (t3) => {
    var _a3;
    (_a3 = e2.onPointerDown) == null ? void 0 : _a3.call(e2, t3), d2.current = true;
  }, onPointerUp: u(e2.onPointerUp, (e3) => {
    var _a3;
    d2.current || ((_a3 = e3.currentTarget) == null ? void 0 : _a3.click());
  }), onKeyDown: u(e2.onKeyDown, (e3) => {
    n2 || e3.target !== e3.currentTarget || (c2.searchRef.current === `` || e3.key !== ` `) && Lu.includes(e3.key) && (e3.currentTarget.click(), e3.preventDefault());
  }) });
}, `MenuItem`)), gd = o.forwardRef($(function(e2, t2) {
  let { __scopeMenu: n2, disabled: r2 = false, textValue: i2, ...a2 } = e2, s2 = sd(pd, n2), c2 = Ju(n2), l2 = o.useRef(null), d2 = y(t2, l2), [f2, p2] = o.useState(false), [m2, h2] = o.useState(``);
  return o.useEffect(() => {
    let e3 = l2.current;
    e3 && h2((e3.textContent ?? ``).trim());
  }, [a2.children]), (0, S.jsx)(Hu.ItemSlot, { scope: n2, disabled: r2, textValue: i2 ?? m2, children: (0, S.jsx)(Oc, { asChild: true, ...c2, focusable: !r2, children: (0, S.jsx)(z.div, { role: `menuitem`, "data-highlighted": f2 ? `` : void 0, "aria-disabled": r2 || void 0, "data-disabled": r2 ? `` : void 0, ...a2, ref: d2, onPointerMove: u(e2.onPointerMove, Md((e3) => {
    r2 ? s2.onItemLeave(e3) : (s2.onItemEnter(e3), e3.defaultPrevented || e3.currentTarget.focus({ preventScroll: true }));
  })), onPointerLeave: u(e2.onPointerLeave, Md((e3) => s2.onItemLeave(e3))), onFocus: u(e2.onFocus, () => p2(true)), onBlur: u(e2.onBlur, () => p2(false)) }) }) });
}, `MenuItemImpl`)), [_d, vd] = Gu(`MenuRadioGroup`, { value: void 0, onValueChange: $(() => {
}, `onValueChange`) }), [yd, bd] = Gu(`MenuItemIndicator`, { checked: false }), xd = o.forwardRef($(function(e2, t2) {
  let { __scopeMenu: n2, ...r2 } = e2;
  return (0, S.jsx)(z.div, { role: `separator`, "aria-orientation": `horizontal`, ...r2, ref: t2 });
}, `MenuSeparator`)), [Sd, Cd] = Gu(`MenuSub`);
function wd(e2) {
  return e2 ? `open` : `closed`;
}
$(wd, `getOpenState`);
function Td(e2) {
  return e2 === `indeterminate`;
}
$(Td, `isIndeterminate`);
function Ed(e2) {
  return Td(e2) ? `indeterminate` : e2 ? `checked` : `unchecked`;
}
$(Ed, `getCheckedState`);
function Dd(e2) {
  let t2 = document.activeElement;
  for (let n2 of e2) if (n2 === t2 || (n2.focus(), document.activeElement !== t2)) return;
}
$(Dd, `focusFirst`);
function Od(e2, t2) {
  return e2.map((n2, r2) => e2[(t2 + r2) % e2.length]);
}
$(Od, `wrapArray`);
function kd(e2, t2, n2) {
  let r2 = t2.length > 1 && Array.from(t2).every((e3) => e3 === t2[0]) ? t2[0] : t2, i2 = n2 ? e2.indexOf(n2) : -1, a2 = Od(e2, Math.max(i2, 0));
  r2.length === 1 && (a2 = a2.filter((e3) => e3 !== n2));
  let o2 = a2.find((e3) => e3.toLowerCase().startsWith(r2.toLowerCase()));
  return o2 === n2 ? void 0 : o2;
}
$(kd, `getNextMatch`);
function Ad(e2, t2) {
  let { x: n2, y: r2 } = e2, i2 = false;
  for (let e3 = 0, a2 = t2.length - 1; e3 < t2.length; a2 = e3++) {
    let o2 = t2[e3], s2 = t2[a2], c2 = o2.x, l2 = o2.y, u2 = s2.x, d2 = s2.y;
    l2 > r2 != d2 > r2 && n2 < (u2 - c2) * (r2 - l2) / (d2 - l2) + c2 && (i2 = !i2);
  }
  return i2;
}
$(Ad, `isPointInPolygon`);
function jd(e2, t2) {
  return t2 ? Ad({ x: e2.clientX, y: e2.clientY }, t2) : false;
}
$(jd, `isPointerInGraceArea`);
function Md(e2) {
  return (t2) => t2.pointerType === `mouse` ? e2(t2) : void 0;
}
$(Md, `whenMouse`);
var Nd = $u, Pd = ed, Fd = id, Id = cd, Ld = hd, Rd = xd, zd = Object.defineProperty, Bd = (e2, t2) => zd(e2, `name`, { value: t2, configurable: true }), Vd = `DropdownMenu`, [Hd, Ud] = E(Vd, [Ku]), Wd = Ku(), [Gd, Kd] = Hd(Vd), qd = Bd((e2) => {
  let { __scopeDropdownMenu: t2, children: n2, dir: r2, open: i2, defaultOpen: a2, onOpenChange: s2, modal: c2 = true } = e2, l2 = Wd(t2), u2 = o.useRef(null), [d2, f2] = K({ prop: i2, defaultProp: a2 ?? false, onChange: s2, caller: Vd });
  return (0, S.jsx)(Gd, { scope: t2, triggerId: W(), triggerRef: u2, contentId: W(), open: d2, onOpenChange: f2, onOpenToggle: o.useCallback(() => f2((e3) => !e3), [f2]), modal: c2, children: (0, S.jsx)(Nd, { ...l2, open: d2, onOpenChange: f2, dir: r2, modal: c2, children: n2 }) });
}, `DropdownMenu`), Jd = `DropdownMenuTrigger`, Yd = o.forwardRef(Bd(function(e2, t2) {
  let { __scopeDropdownMenu: n2, disabled: r2 = false, ...i2 } = e2, a2 = Kd(Jd, n2), o2 = Wd(n2), s2 = y(t2, a2.triggerRef);
  return (0, S.jsx)(Pd, { asChild: true, ...o2, children: (0, S.jsx)(z.button, { type: `button`, id: a2.triggerId, "aria-haspopup": `menu`, "aria-expanded": a2.open, "aria-controls": a2.open ? a2.contentId : void 0, "data-state": a2.open ? `open` : `closed`, "data-disabled": r2 ? `` : void 0, disabled: r2, ...i2, ref: s2, onPointerDown: u(e2.onPointerDown, (e3) => {
    !r2 && e3.button === 0 && e3.ctrlKey === false && (a2.onOpenToggle(), a2.open || e3.preventDefault());
  }), onKeyDown: u(e2.onKeyDown, (e3) => {
    r2 || ([`Enter`, ` `].includes(e3.key) && a2.onOpenToggle(), e3.key === `ArrowDown` && a2.onOpenChange(true), [`Enter`, ` `, `ArrowDown`].includes(e3.key) && e3.preventDefault());
  }) }) });
}, `DropdownMenuTrigger`)), Xd = Bd((e2) => {
  let { __scopeDropdownMenu: t2, ...n2 } = e2, r2 = Wd(t2);
  return (0, S.jsx)(Fd, { ...r2, ...n2 });
}, `DropdownMenuPortal`), Zd = `DropdownMenuContent`, Qd = o.forwardRef(Bd(function(e2, t2) {
  let { __scopeDropdownMenu: n2, ...r2 } = e2, i2 = Kd(Zd, n2), a2 = Wd(n2), s2 = o.useRef(false);
  return (0, S.jsx)(Id, { id: i2.contentId, "aria-labelledby": i2.triggerId, ...a2, ...r2, ref: t2, onCloseAutoFocus: u(e2.onCloseAutoFocus, (e3) => {
    var _a3;
    s2.current || ((_a3 = i2.triggerRef.current) == null ? void 0 : _a3.focus()), s2.current = false, e3.preventDefault();
  }), onInteractOutside: u(e2.onInteractOutside, (e3) => {
    let t3 = e3.detail.originalEvent, n3 = t3.button === 0 && t3.ctrlKey === true, r3 = t3.button === 2 || n3;
    (!i2.modal || r3) && (s2.current = true);
  }), style: { ...e2.style, "--radix-dropdown-menu-content-transform-origin": `var(--radix-popper-transform-origin)`, "--radix-dropdown-menu-content-available-width": `var(--radix-popper-available-width)`, "--radix-dropdown-menu-content-available-height": `var(--radix-popper-available-height)`, "--radix-dropdown-menu-trigger-width": `var(--radix-popper-anchor-width)`, "--radix-dropdown-menu-trigger-height": `var(--radix-popper-anchor-height)` } });
}, `DropdownMenuContent`)), $d = o.forwardRef(Bd(function(e2, t2) {
  let { __scopeDropdownMenu: n2, ...r2 } = e2, i2 = Wd(n2);
  return (0, S.jsx)(Ld, { ...i2, ...r2, ref: t2 });
}, `DropdownMenuItem`)), ef = o.forwardRef(Bd(function(e2, t2) {
  let { __scopeDropdownMenu: n2, ...r2 } = e2, i2 = Wd(n2);
  return (0, S.jsx)(Rd, { ...i2, ...r2, ref: t2 });
}, `DropdownMenuSeparator`)), tf = qd, nf = Yd, rf = Xd, af = Qd, of = $d, sf = ef, cf = Object.defineProperty, lf = (e2, t2) => cf(e2, `name`, { value: t2, configurable: true }), uf = `Switch`, [df, ff] = E(uf), [pf, mf] = df(uf);
function hf(e2) {
  let { __scopeSwitch: t2, checked: n2, children: r2, defaultChecked: i2, disabled: a2, form: s2, name: c2, onCheckedChange: l2, required: u2, value: d2 = `on`, internal_do_not_use_render: f2 } = e2, [p2, m2] = K({ prop: n2, defaultProp: i2 ?? false, onChange: l2, caller: uf }), [h2, g2] = o.useState(null), [_2, v2] = o.useState(null), y2 = o.useRef(false), [b2, x2] = o.useReducer((e3) => e3 + 1, 0), C2 = { checked: p2, setChecked: m2, disabled: a2, control: h2, setControl: g2, name: c2, form: s2, value: d2, hasConsumerStoppedPropagationRef: y2, userInteractionCount: b2, onUserInteraction: x2, required: u2, defaultChecked: i2, isFormControl: !h2 || !!s2 || !!h2.closest(`form`), bubbleInput: _2, setBubbleInput: v2 };
  return (0, S.jsx)(pf, { scope: t2, ...C2, children: Cf(f2) ? f2(C2) : r2 });
}
lf(hf, `SwitchProvider`);
var gf = `SwitchTrigger`, _f = o.forwardRef(lf(function({ __scopeSwitch: e2, onClick: t2, ...n2 }, r2) {
  let { control: i2, form: a2, value: s2, disabled: c2, checked: l2, required: d2, setControl: f2, setChecked: p2, hasConsumerStoppedPropagationRef: m2, onUserInteraction: h2, isFormControl: g2, bubbleInput: _2 } = mf(gf, e2), v2 = y(r2, f2), b2 = o.useRef(l2);
  return o.useEffect(() => {
    let e3 = a2 ? i2 == null ? void 0 : i2.ownerDocument.getElementById(a2) : i2 == null ? void 0 : i2.form;
    if (e3 instanceof HTMLFormElement) {
      let t3 = lf(() => p2(b2.current), `reset`);
      return e3.addEventListener(`reset`, t3), () => e3.removeEventListener(`reset`, t3);
    }
  }, [i2, a2, p2]), (0, S.jsx)(z.button, { type: `button`, role: `switch`, "aria-checked": l2, "aria-required": d2, "data-state": wf(l2), "data-disabled": c2 ? `` : void 0, disabled: c2, value: s2, ...n2, ref: v2, onClick: u(t2, (e3) => {
    h2(), p2((e4) => !e4), _2 && g2 && (m2.current = e3.isPropagationStopped(), m2.current || e3.stopPropagation());
  }) });
}, `SwitchTrigger`)), vf = o.forwardRef(lf(function(e2, t2) {
  let { __scopeSwitch: n2, name: r2, checked: i2, defaultChecked: a2, required: o2, disabled: s2, value: c2, onCheckedChange: l2, form: u2, ...d2 } = e2;
  return (0, S.jsx)(hf, { __scopeSwitch: n2, checked: i2, defaultChecked: a2, disabled: s2, required: o2, onCheckedChange: l2, name: r2, form: u2, value: c2, internal_do_not_use_render: ({ isFormControl: e3 }) => (0, S.jsxs)(S.Fragment, { children: [(0, S.jsx)(_f, { ...d2, ref: t2, __scopeSwitch: n2 }), e3 && (0, S.jsx)(Sf, { __scopeSwitch: n2 })] }) });
}, `Switch`)), yf = `SwitchThumb`, bf = o.forwardRef(lf(function(e2, t2) {
  let { __scopeSwitch: n2, ...r2 } = e2, i2 = mf(yf, n2);
  return (0, S.jsx)(z.span, { "data-state": wf(i2.checked), "data-disabled": i2.disabled ? `` : void 0, ...r2, ref: t2 });
}, `SwitchThumb`)), xf = `SwitchBubbleInput`, Sf = o.forwardRef(lf(function({ __scopeSwitch: e2, onClick: t2, ...n2 }, r2) {
  let { control: i2, hasConsumerStoppedPropagationRef: a2, userInteractionCount: s2, checked: c2, defaultChecked: l2, required: d2, disabled: f2, name: p2, value: m2, form: h2, bubbleInput: g2, setBubbleInput: _2 } = mf(xf, e2), v2 = y(r2, _2), b2 = ur(i2), x2 = o.useRef(false), C2 = o.useRef(c2), w2 = o.useRef(s2);
  o.useEffect(() => {
    let e3 = g2;
    if (!e3) return;
    let t3 = window.HTMLInputElement.prototype, n3 = Object.getOwnPropertyDescriptor(t3, `checked`).set, r3 = s2 !== w2.current;
    w2.current = s2;
    let i3 = C2.current !== c2;
    C2.current = c2;
    let o2 = !(r3 && a2.current);
    if (i3 && n3) {
      x2.current = !r3;
      let t4 = new Event(`click`, { bubbles: o2 });
      n3.call(e3, c2), e3.dispatchEvent(t4), x2.current = false;
    }
  }, [g2, c2, a2, s2]);
  let T2 = o.useRef(c2);
  return (0, S.jsx)(z.input, { type: `checkbox`, "aria-hidden": true, defaultChecked: l2 ?? T2.current, required: d2, disabled: f2, name: p2, value: m2, form: h2, ...n2, tabIndex: -1, ref: v2, onClick: u(t2, (e3) => {
    x2.current && e3.stopPropagation();
  }), style: { ...n2.style, ...b2, position: `absolute`, pointerEvents: `none`, opacity: 0, margin: 0, transform: `translateX(-100%)` } });
}, `SwitchBubbleInput`));
function Cf(e2) {
  return typeof e2 == `function`;
}
lf(Cf, `isFunction`);
function wf(e2) {
  return e2 ? `checked` : `unchecked`;
}
lf(wf, `getState`);
export { Ua as $, _s as A, ks as B, ol as C, Kc as D, qc as E, hs as F, _o as G, Za as H, Us as I, ho as J, ao as K, Vs as L, Fs as M, zs as N, Jc as O, Ls as P, Ha as Q, ls as R, bl as S, Yc as T, yo as U, So as V, lo as W, Ga as X, $a as Y, Wa as Z, Vl as _, rf as a, M as at, Gl as b, nf as c, r as ct, xu as d, q as et, fu as f, Kl as g, Hl as h, of as i, di as it, fs as j, ss as k, au as l, Wl as m, bf as n, ui as nt, tf as o, x as ot, Ul as p, ro as q, af as r, pi as rt, sf as s, a as st, vf as t, fi as tt, mu as u, Bl as v, cl as w, zl as x, Rl as y, ds as z };
