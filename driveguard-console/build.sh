#!/bin/sh
# Publish only console assets and the data-only browser export.
set -eu
mkdir -p dist/initial/alerts dist/initial/drives dist/vendor
cp index.html app.css app.js browser-model.js feed.js static-api.js dist/
cp initial/meta.json initial/manifest.json initial/browser-model.json initial/model.json initial/monitoring.json initial/overview.json initial/pipeline.json dist/initial/
cp initial/alerts/*.json dist/initial/alerts/
cp initial/drives/*.json dist/initial/drives/
cp vendor/chart.umd.js dist/vendor/
