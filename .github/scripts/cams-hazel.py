"""Hazel pollen of CAMS (Atmosphere Data Store) at the places given on stdin as [[lat, lon], ...].

    ADS_API_KEY=... python3 cams-hazel.py 2027-01-20 < places.json

Prints one list per place: the hourly values (grains/m3, null = none) of the run of that day (00 UTC), hour 0 to 96.
Called by build-hazel.js. Needs: pip install cdsapi netCDF4
"""
import json
import os
import sys
import tempfile
import zipfile


def read(path, places):
    import netCDF4
    import numpy as np
    with netCDF4.Dataset(path) as data:
        lat = np.asarray(data.variables["latitude"][:], dtype=float)
        lon = (np.asarray(data.variables["longitude"][:], dtype=float) + 180) % 360 - 180
        names = [name for name, v in data.variables.items() if {"latitude", "longitude"} <= set(v.dimensions)]
        if len(names) != 1:
            raise SystemExit(f"cams-hazel: one variable expected, found {names}")
        variable = data.variables[names[0]]
        if variable.dimensions[-2:] != ("latitude", "longitude"):
            raise SystemExit(f"cams-hazel: unexpected dimensions {variable.dimensions}")
        values = np.ma.filled(np.ma.asarray(variable[:], dtype=float), np.nan)
        values = values.reshape(-1, len(lat), len(lon))
    out = []
    for place_lat, place_lon in places:
        i, j = int(abs(lat - place_lat).argmin()), int(abs(lon - place_lon).argmin())
        if abs(lat[i] - place_lat) > 0.2 or abs(lon[j] - place_lon) > 0.2:  # outside the area
            out.append([])
            continue
        out.append([None if v != v else round(float(v), 2) for v in values[:, i, j]])
    return out


def download(day, folder):
    import cdsapi
    client = cdsapi.Client(url="https://ads.atmosphere.copernicus.eu/api", key=os.environ["ADS_API_KEY"], quiet=True)
    target = os.path.join(folder, "hazel.zip")
    client.retrieve("cams-europe-air-quality-forecasts", {
        "variable": ["hazel_pollen"], "model": ["ensemble"], "level": ["0"], "date": [f"{day}/{day}"], "type": ["forecast"],
        "time": ["00:00"], "leadtime_hour": [str(h) for h in range(97)], "data_format": "netcdf_zip",
        "area": [72, -25, 30, 45]}, target)  # the edges of the data: beyond them ADS refuses the whole request
    with zipfile.ZipFile(target) as archive:
        name = next(n for n in archive.namelist() if n.endswith(".nc"))
        with open(os.path.join(folder, "hazel.nc"), "wb") as file:
            file.write(archive.read(name))
    return os.path.join(folder, "hazel.nc")


if __name__ == "__main__":
    points = json.load(sys.stdin)
    with tempfile.TemporaryDirectory() as tmp:
        # a file instead of a day: for the test
        source = sys.argv[1] if sys.argv[1].endswith(".nc") else download(sys.argv[1], tmp)
        json.dump(read(source, points), sys.stdout)
