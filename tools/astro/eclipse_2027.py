"""The solar eclipse of 2 August 2027 at the places of the site -> .github/scripts/eclipse-2027.json
Run by hand (needs `pip install ephem`):  python tools/astro/eclipse_2027.py places.json
places.json: [{url, c, lat, lon}] of .github/scripts/places.js. Topocentric Sun and Moon (VSOP87/ELP in PyEphem),
no refraction (it moves both the same way). Checked in main() against published times (Tangier, Luxor)."""
import json, math, sys
import ephem

def circumstances(lat, lon):
    o = ephem.Observer(); o.lat, o.lon, o.elevation, o.pressure = str(lat), str(lon), 0, 0
    def at(sec):
        o.date = ephem.Date('2027/8/2 07:00:00') + sec * ephem.second
        s, m = ephem.Sun(o), ephem.Moon(o)
        d = float(ephem.separation((s.ra, s.dec), (m.ra, m.dec)))
        return d, float(s.radius), float(m.radius), math.degrees(s.alt)
    gap = lambda sec: (lambda v: v[0] - v[1] - v[2])(at(sec))
    # the smallest distance: coarse, then golden section
    t0 = min(range(0, 16000, 120), key=lambda t: at(t)[0])
    a, b = t0 - 120, t0 + 120
    while b - a > 0.2:
        c, d = a + (b - a) * 0.382, a + (b - a) * 0.618
        if at(c)[0] < at(d)[0]: b = d
        else: a = c
    mx = (a + b) / 2
    d, rs, rm, alt = at(mx)
    if d >= rs + rm: return None
    def root(f, lo, hi):
        flo = f(lo) > 0
        while hi - lo > 0.2:
            mid = (lo + hi) / 2
            if (f(mid) > 0) == flo: lo = mid
            else: hi = mid
        return (lo + hi) / 2
    first, last = root(gap, mx - 7000, mx), root(gap, mx, mx + 7000)
    mag = (rs + rm - d) / (2 * rs)
    total = 0
    if d <= rm - rs:
        # the Moon's smaller radius of the umbra (k = 0.272281, the valleys of its limb), as in the published tables
        inner = lambda sec: (lambda v: v[0] - (v[2] * 0.272281 / 0.2725076 - v[1]))(at(sec))
        total = root(inner, mx, mx + 400) - root(inner, mx - 400, mx); ob = 1.0; mag = rm / rs
    else:
        A = math.acos((d*d + rs*rs - rm*rm) / (2*d*rs)); B = math.acos((d*d + rm*rm - rs*rs) / (2*d*rm))
        ob = (rs*rs*(A - math.sin(2*A)/2) + rm*rm*(B - math.sin(2*B)/2)) / (math.pi*rs*rs)
    iso = lambda sec: ephem.Date(ephem.Date('2027/8/2 07:00:00') + sec * ephem.second).datetime().strftime('%Y-%m-%dT%H:%M:%SZ')
    return dict(start=iso(first), max=iso(mx), end=iso(last), pct=round(ob*100, 1), mag=round(mag, 3), alt=round(alt), total=round(total))

if __name__ == '__main__':
    print('Tangier', circumstances(35.7595, -5.8340)); print('Luxor', circumstances(25.6872, 32.6396)); print('Sofia', circumstances(42.6977, 23.3219))
    extra = [('ceuta', 35.8894, -5.3213), ('tarifa', 36.0143, -5.6044), ('cadiz', 36.5271, -6.2886), ('gibraltar', 36.1408, -5.3536), ('algeciras', 36.1408, -5.4562), ('marbella', 36.5101, -4.8825)]
    out = {p['url']: circumstances(p['lat'], p['lon']) for p in json.load(open(sys.argv[1]))}
    out['extra'] = {n: circumstances(a, b) for n, a, b in extra}
    # the cities of the Romanian, Polish, Czech and Greek pages (text-fullmoon-intl.js), as {lang: [[name, lat, lon], …]}
    if len(sys.argv) > 2: out['home'] = {lang: [[n, circumstances(a, b)] for n, a, b in cities] for lang, cities in json.load(open(sys.argv[2])).items()}
    print(out['extra']); print([k for k, v in out.items() if v is None])
    print({k: v['pct'] for k, v in list(out.items()) if k not in ('extra', 'home') and v and k.count('/') == 4 and any(x in k for x in ['madrid','malaga','seville','london','paris','berlin','rome','athens','amsterdam','warsaw','lisbon','valletta','oslo'])})
    json.dump(out, open('.github/scripts/eclipse-2027.json', 'w'), separators=(',', ':'))
