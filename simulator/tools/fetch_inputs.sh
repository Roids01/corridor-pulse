#!/bin/sh
# Downloads the public data the Greater Boston map is built from, into tools/input/.
# Needs git and network access to github.com. Run from simulator/tools.
set -e
mkdir -p input && cd input
tmp=$(mktemp -d)
git clone -q --depth 1 --filter=blob:none --no-checkout https://github.com/xixierin/mbta-typologies.git "$tmp/typ"
(cd "$tmp/typ" && git checkout -q HEAD -- docs/data/mbta_communities.geojson docs/data/stations.json docs/data/rapid_transit.geojson docs/data/commuter_rail_new2.geojson docs/data/bus_lines.geojson)
cp "$tmp"/typ/docs/data/*.geojson "$tmp"/typ/docs/data/stations.json .
git clone -q --depth 1 --filter=blob:none --no-checkout https://github.com/reframe-biker/mahousing.git "$tmp/mah"
(cd "$tmp/mah" && git checkout -q HEAD -- data/ma-towns.geojson data/towns)
cp "$tmp"/mah/data/ma-towns.geojson . && rm -rf towns && cp -r "$tmp"/mah/data/towns .
git clone -q --depth 1 --filter=blob:none --no-checkout https://github.com/MAPC/datacommon.git "$tmp/dc"
f="app/assets/data/tabular.econ_es202_naics_2d_m_2001_2002_2003_2004_2005_2006_2007_2008_2009_2010_2011_2012_2013_2014_2015_2016_2017.csv"
(cd "$tmp/dc" && git checkout -q HEAD -- "$f")
cp "$tmp/dc/$f" es202_naics_2d.csv
rm -rf "$tmp"
echo "inputs ready in tools/input"
# The MBTA's schedule (GTFS), for 4_routes.mjs
curl -sSL -o MBTA_GTFS.zip https://cdn.mbta.com/MBTA_GTFS.zip && rm -rf gtfs && mkdir gtfs && unzip -q MBTA_GTFS.zip -d gtfs && rm MBTA_GTFS.zip
echo "MBTA schedule ready in tools/input/gtfs"
