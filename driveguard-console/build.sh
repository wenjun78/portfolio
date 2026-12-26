#!/bin/sh
# Run from driveguard-console/. Keep source tools and deployment settings out of the output.
set -eu
mkdir -p dist/initial dist/vendor
cp index.html app.css app.js browser-model.js static-api.js dist/
cp initial/meta.json initial/model.json initial/monitoring.json initial/overview.json initial/pipeline.json dist/initial/
cp vendor/chart.umd.js dist/vendor/
