#!/bin/sh
exec "${CHROMIUM_BIN:-/usr/bin/chromium}" --disable-webgl --disable-gpu "$@"
