// Made by scripts/shade.mjs from the app's lib/shade.ts and next/lib/white-name.ts. Don't edit it here.
(function () {
var __read = (this && this.__read) || function (o, n) {
    var m = typeof Symbol === "function" && o[Symbol.iterator];
    if (!m) return o;
    var i = m.call(o), r, ar = [], e;
    try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
    }
    catch (error) { e = { error: error }; }
    finally {
        try {
            if (r && !r.done && (m = i["return"])) m.call(i);
        }
        finally { if (e) throw e.error; }
    }
    return ar;
};
var HEX = /^#[0-9a-f]{6}$/i;
var isShade = function (key) { return !!key && HEX.test(key); };
var toLinear = function (v) { return (v <= 0.04045 ? v / 12.92 : Math.pow(((v + 0.055) / 1.055), 2.4)); };
var fromLinear = function (v) { return (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, (1 / 2.4)) - 0.055); };
var channels = function (hex) { return [1, 3, 5].map(function (i) { return toLinear(parseInt(hex.slice(i, i + 2), 16) / 255); }); };
function lab(hex) {
    var _a = __read(channels(hex), 3), r = _a[0], g = _a[1], b = _a[2];
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
        0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
}
function toLch(hex) {
    var _a = __read(lab(hex), 3), l = _a[0], a = _a[1], b = _a[2];
    return { l: l, c: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
}
function apart(x, y) {
    var _a = __read([lab(x), lab(y)], 2), a = _a[0], b = _a[1];
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
function linearOf(_a) {
    var l = _a.l, c = _a.c, h = _a.h;
    var a = c * Math.cos((h * Math.PI) / 180);
    var b = c * Math.sin((h * Math.PI) / 180);
    var x = Math.pow((l + 0.3963377774 * a + 0.2158037573 * b), 3);
    var y = Math.pow((l - 0.1055613458 * a - 0.0638541728 * b), 3);
    var z = Math.pow((l - 0.0894841775 * a - 1.291485548 * b), 3);
    return [
        4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
        -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
        -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
    ];
}
function mostChroma(l, h) {
    var lo = 0;
    var hi = 0.4;
    for (var i = 0; i < 18; i++) {
        var mid = (lo + hi) / 2;
        if (linearOf({ l: l, c: mid, h: h }).every(function (v) { return v >= -0.0005 && v <= 1.0005; }))
            lo = mid;
        else
            hi = mid;
    }
    return lo;
}
function fromLch(_a) {
    var l = _a.l, c = _a.c, h = _a.h;
    var inside = Math.min(c, mostChroma(l, h));
    return "#".concat(linearOf({ l: l, c: inside, h: h })
        .map(function (v) { return Math.round(Math.min(1, Math.max(0, fromLinear(Math.min(1, Math.max(0, v))))) * 255).toString(16).padStart(2, '0'); })
        .join(''));
}
function luminance(hex) {
    var _a = __read(channels(hex), 3), r = _a[0], g = _a[1], b = _a[2];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
    var _a = __read([luminance(a), luminance(b)].sort(function (x, y) { return y - x; }), 2), hi = _a[0], lo = _a[1];
    return (hi + 0.05) / (lo + 0.05);
}
var READS = 5;
var WHITE_READS = 0.157;
var DARK_READS = 0.206;
var known = new Map();
function shadeColor(hex) {
    var key = hex.toLowerCase();
    var s = known.get(key);
    if (!s) {
        var _a = toLch(key), l = _a.l, c = _a.c, h = _a.h;
        s = { key: key, label: 'Shade', cover: key, spine: fromLch({ l: Math.max(0.1, l - 0.055), c: c * 1.134, h: h + 1 }), tone: luminance(key) < (WHITE_READS + DARK_READS) / 2 ? 'deep' : 'light' };
        known.set(key, s);
    }
    return s;
}
var whiteName = (function () {
    var DEEP_ENOUGH = 0.3;
    var COVER_FOOT = 0.4;
    var GLOW = 0.13;
    var EASE = { full: 0.25, light: 0.03 };
    var from = function (h, to) { return Math.abs(((h - to + 540) % 360) - 180); };
    var near = function (h, to, reach) { return Math.max(0, 1 - from(h, to) / reach); };
    var eased = function (h) { return Math.min(1, 1.6 * Math.max(near(h, 128, 28), near(h, 8, 34), near(h, 230, 32))); };
    function deeper(hex, light) {
        if (luminance(hex) <= light)
            return hex;
        var _a = toLch(hex), top = _a.l, c = _a.c, h = _a.h;
        var sunny = near(h, 90, 30);
        var toGold = Math.min(1, near(h, 94, 27) * 3) * Math.max(0, h - 71);
        var full = Math.max(Math.min(c * 1.65, 0.175), 0.115 + 0.04 * sunny + 0.04 * near(h, 18, 35));
        var own = Math.min(1, Math.max(0, (c - 0.012) / 0.02)) * (1 - EASE.full * eased(h));
        var at = function (l) {
            var far = Math.min(1, (top - l) / 0.22);
            return fromLch({ l: l, c: c + (full - c) * far * own, h: (h + (10 * near(h, 128, 12) - 9 * near(h, 20, 14)) * far - toGold * Math.min(1, far * 1.6) + 360) % 360 });
        };
        var _b = __read([0.1, top], 2), lo = _b[0], hi = _b[1];
        for (var i = 0; i < 10; i++) {
            var mid = (lo + hi) / 2;
            if (luminance(at(mid)) <= light)
                lo = mid;
            else
                hi = mid;
        }
        return at(lo);
    }
    var footOf = function (hex, palest) {
        var y = luminance(hex);
        if (y <= DEEP_ENOUGH)
            return y;
        return Math.min(y, DEEP_ENOUGH + (palest - DEEP_ENOUGH) * Math.min(1, (y - DEEP_ENOUGH) / 0.6) + EASE.light * eased(toLch(hex).h));
    };
    var alpha = function (hex, a) { return "rgba(".concat([1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }).join(','), ",").concat(a, ")"); };
    function nameGlow(hex) {
        var c = deeper(hex, GLOW);
        var more = luminance(hex) > DEEP_ENOUGH ? 0.25 * eased(toLch(hex).h) : 0;
        return { glow: alpha(c, 0.55 + more), spineGlow: alpha(c, Math.min(1, 0.75 + more)) };
    }
    var SPINE_GLOW = 0.09;
    function shadowOf(hex) {
        var _a = toLch(hex), top = _a.l, c = _a.c, h = _a.h;
        var _b = __read([0.1, top], 2), lo = _b[0], hi = _b[1];
        var at = function (l) { return fromLch({ l: l, c: c * (1 + (top - l) * 1.3), h: h }); };
        for (var i = 0; i < 12; i++) {
            var mid = (lo + hi) / 2;
            if (luminance(at(mid)) <= SPINE_GLOW)
                lo = mid;
            else
                hi = mid;
        }
        return at(lo);
    }
    function spineGlows(hex) {
        if (luminance(hex) <= DEEP_ENOUGH)
            return [{ color: nameGlow(hex).spineGlow, y: 0.5, radius: 2.5 }];
        var c = shadowOf(hex);
        return [
            { color: alpha(c, 0.95), y: 0.5, radius: 1 },
            { color: alpha(c, 0.8), y: 0, radius: 2.5 },
            { color: alpha(c, 0.45), y: 0, radius: 5 },
        ];
    }
    var spineOf = function (hex) {
        var _a = toLch(hex), l = _a.l, c = _a.c, h = _a.h;
        return fromLch({ l: l - 0.055, c: c * (1.134 - 0.13 * eased(h)), h: h + 1 });
    };
    var known = new Map();
    function nameGround(cover) {
        var g = known.get(cover);
        if (!g) {
            var under = function (hex) { return (hex === cover ? null : { cover: hex, spine: spineOf(hex) }); };
            g = {
                foot: under(deeper(cover, footOf(cover, COVER_FOOT))),
                glow: nameGlow(cover).glow,
                spine: spineGlows(cover),
            };
            known.set(cover, g);
        }
        return g;
    }
    var COVER_FALL = [0.22, 0.84];
    var SPINE_FALL = [-0.06, 0.34];
    var STEPS = 6;
    function fall(top, foot, _a) {
        var _b = __read(_a, 2), start = _b[0], end = _b[1];
        var mix = function (t) { return "#".concat([1, 3, 5].map(function (i) { return Math.round(parseInt(top.slice(i, i + 2), 16) * (1 - t) + parseInt(foot.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0'); }).join('')); };
        var stops = Array.from({ length: STEPS + 1 }, function (_, i) {
            var t = i / STEPS;
            return { at: start + (end - start) * t, by: t * t * (3 - 2 * t) };
        });
        var first = stops.findIndex(function (s) { return s.at >= 0; });
        if (first > 0) {
            var _c = __read([stops[first - 1], stops[first]], 2), a = _c[0], b = _c[1];
            stops.splice(0, first, { at: 0, by: a.by + ((b.by - a.by) * -a.at) / (b.at - a.at) });
        }
        return "linear-gradient(180deg, ".concat(stops.map(function (s) { return "".concat(mix(s.by), " ").concat(Math.round(s.at * 1000) / 10, "%"); }).join(', '), ")");
    }
    return { nameGround: nameGround, fall: fall, COVER_FALL: COVER_FALL };
})();

  var INK = '#1d2422', nameGround = whiteName.nameGround, fall = whiteName.fall, COVER_FALL = whiteName.COVER_FALL;
  function mix(a, b, t) {
    return '#' + [1, 3, 5].map(function (i) {
      var x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16);
      return ('0' + Math.round(x + (y - x) * t).toString(16)).slice(-2);
    }).join('');
  }
  // binder-art.tsx BinderCover: the board, its spine and its edge as they fall to their foot, and the name's shadow.
  window.trackaShade = {
    is: function (key) { return typeof key === 'string' && isShade(key); },
    of: shadeColor,
    face: function (cover, spine, deep) {
      var g = nameGround(cover), edge = mix(spine, INK, deep ? 0.4 : 0.16), f = g.foot;
      return {
        cover: f ? fall(cover, f.cover, COVER_FALL) : cover,
        spine: f ? fall(spine, f.spine, COVER_FALL) : spine,
        edge: f ? fall(edge, mix(f.spine, INK, 0.16), COVER_FALL) : edge,
        foot: f ? 0.05 : 0.1,
        glow: g.glow
      };
    }
  };
})();
