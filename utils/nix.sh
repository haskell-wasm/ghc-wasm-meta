#!/bin/sh

exec podman run -it --rm \
  --env CI_PROJECT_DIR=/workspace \
  --env CPUS=16 \
  --env LANG=C.UTF-8 \
  --env NIXPKGS_ALLOW_UNFREE=1 \
  --init \
  --mount type=tmpfs,tmpfs-mode=0755,destination=/nix/var/nix/builds \
  --pids-limit -1 \
  --shm-size 1G \
  --tmpfs /tmp:exec \
  --tmpfs /var/tmp:exec \
  --network=pasta:-T,8317 \
  --volume "$PWD":/workspace \
  --workdir /workspace \
  ghcr.io/nixos/nix \
  bash -c \
  'echo "accept-flake-config = true" >> /etc/nix/nix.conf && echo "allow-dirty-locks = true" >> /etc/nix/nix.conf && echo "compress-build-log = false" >> /etc/nix/nix.conf && echo "experimental-features = nix-command flakes" >> /etc/nix/nix.conf && echo "cores = $CPUS" >> /etc/nix/nix.conf && echo "max-jobs = $CPUS" >> /etc/nix/nix.conf && echo "download-buffer-size = 1073741824" >> /etc/nix/nix.conf && echo "extra-substituters = https://cache.iog.io https://nixcache.reflex-frp.org" >> /etc/nix/nix.conf && echo "extra-trusted-public-keys = hydra.iohk.io:f/Ea+s+dFdN+3Y/G+FDgSq+a5NEWhJGzdjvKNGv0/EQ= ryantrinkle.com-1:JJiAKaRv9mWgpVAz8dwewnZe0AzzEAzPkagE9SP5NWI=" >> /etc/nix/nix.conf && echo "sandbox = true" >> /etc/nix/nix.conf && nix shell .#all_9_14 --command wasm32-wasi-cabal update --ignore-project && nix run nixpkgs#gnused -- -i -e "s/\$ncpus/$CPUS/" "$HOME/.ghc-wasm/.cabal/config" && exec bash -i'
