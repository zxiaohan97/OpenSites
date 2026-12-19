"""Rebuild the 2013–2035 geometric projections using NASA/JPL Horizons.

Run with Python 3.10+ (standard library). Each request is a daily ICRF vector
table centred on the Sun. The webpage only needs the precomputed heights.js.
"""
from datetime import datetime, timedelta
from math import sin, cos, radians, sqrt
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen
import json
import sys

AU = 149597870.7 # km
START = datetime(2013, 1, 1)
STOP = datetime(2035, 1, 1)
DAYS = (STOP - START).days

def positions(body):
    args = dict(COMMAND=body, CENTER="500@10", QUANTITIES="14,15,19,20",
                START_TIME="2013-01-01", STOP_TIME="2035-01-01", STEP_SIZE="1d",
                CSV_FORMAT="YES", EPHEM_TYPE="VECTORS", VEC_TABLE="1",
                REF_PLANE="FRAME", OUT_UNITS="AU-D", VEC_CORR="NONE", TIME_TYPE="UT")
    if len(sys.argv) == 2:
        data = (Path(sys.argv[1]) / (body + ".jpl")).read_text()
    else:
        query = urlencode({k:"'" + v + "'" for k,v in args.items()})
        with urlopen("https://ssd.jpl.nasa.gov/api/horizons.api?format=text&" + query, timeout=120) as res:
            data = res.read().decode()
    rows = data.split("$$SOE")[1].split("$$EOE")[0].strip().splitlines()
    assert len(rows) == DAYS + 1
    for i, row in enumerate(rows):
        cols = row.split(",")
        assert float(cols[0]) == 2456293.5 + i
        yield tuple(map(float, cols[2:5]))

def dot(a,b):
    return sum(x*y for x,y in zip(a,b))

def unit(a):
    return tuple(x/sqrt(dot(a,a)) for x in a)

def pole(day):
    # Jupiter north pole, IAU convention from NAIF pck00011.tpc (BODY599).
    # A constant ~69 s offset UT -> TDB suffices for these slow pole terms.
    t = (2456293.5 + day + 69.184/86400 - 2451545.0) / 36525
    phases = [(99.360714,4850.4046),(175.895369,1191.9605),(300.323162,262.5475),
              (114.012305,6070.2476),(49.511251,64.3)]
    angles = [radians(a + b*t) for a,b in phases]
    ra = radians(268.056595 - 0.006499*t + dot(map(sin,angles),[.000117,.000938,.001432,.000030,.002150]))
    de = radians(64.495303 + 0.002413*t + dot(map(cos,angles),[.000050,.000404,.000617,-.000013,.000926]))
    return cos(de)*cos(ra),cos(de)*sin(ra),sin(de)

def projection(i, earth, jupiter):
    n = pole(i)
    tilt = radians(23.43928)
    # Line of nodes of the J2000 ecliptic and Jupiter's equator.
    u = unit((-sin(tilt)*n[2]-cos(tilt)*n[1],cos(tilt)*n[0],sin(tilt)*n[0]))
    sun_h = -dot(jupiter,n)*AU
    return [round(sun_h+dot(earth,n)*AU),round(sun_h),round(dot(earth,u)*1e5)]

if __name__=="__main__":
    h = [projection(i,e,j) for i,(e,j) in enumerate(zip(positions("399"),positions("599")))]
    assert len(h)==DAYS+1
    for k in range(2):
        for i in range(DAYS):
            a,b=h[i][k],h[i+1][k]
            if (a<0)!=(b<0):
                print(["Earth","Sun"][k],(START+timedelta(days=i+a/(a-b))).date())
    # Every fourth day, interpolated on the client. Each row is [Earth height
    # in km, Sun height in km, horizontal offset of Earth in 10^-5 AU].
    lines = ["// NASA/JPL Horizons. 2013-01-01 UTC, interval 4 days. See prepare.py.",
             "const samples = ["]
    for i in range(0,len(h)-3,4):
        lines.append("  " + json.dumps(h[i],separators=(',',':')) + ",")
    lines.append("];")
    Path(__file__).with_name("heights.js").write_text("\n".join(lines)+"\n")
