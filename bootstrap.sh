#!/bin/sh

set -eu

cd "$(mktemp -d)"

curl -f -L https://github.com/haskell-wasm/ghc-wasm-meta/archive/refs/heads/master.tar.gz | tar xz --strip-components=1

exec ./setup.sh
