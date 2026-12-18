#!/usr/bin/env bun

async function fetchJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

const meta_json = await fetchJSON(
  "https://raw.githubusercontent.com/haskell-wasm/ghc-wasm-bindists/master/meta.json",
);

function sri2hex(sri) {
  const [_algo, b64] = sri.split("-");

  return Uint8Array.fromBase64(b64).toHex();
}

// Keep GHCup's Unix install steps, but only link unversioned wrappers
// present after make install. GHCup adds the version suffixes itself.
const dlInstallSpec = {
  configure: { configArgs: ["--prefix=${PREFIX}"] },
  make: {
    makeArgs: ["install"],
    makeEnv: { env: [["DESTDIR", "${TMPDIR}"]], union: "PreferSpec" },
  },
  preserveMtimes: true,
  exeSymLinked: [
    {
      targetPattern: ["bin/wasm32-wasi-*"],
      targetPatternIgnore: ["bin/*.*"],
      linkName: "${TARGETFN}-${PKGVER}",
      pVPMajorLinks: true,
      setName: "${TARGETFN}",
    },
  ],
};

function meta2ghcup(obj) {
  return {
    dlHash: sri2hex(obj.sriHash),
    dlSubdir: obj.ghcSubdir,
    dlUri: obj.mirrorUrl,
    dlOutput: `${sri2hex(obj.sriHash)}.tar.xz`,
    dlInstallSpec,
  };
}

const ghcup_metadata = {
  toolRequirements: {},
  ghcupDownloads: { GHC: {} },
};

for (const flavour of ["gmp", "10.0", "9.14", "9.12", "9.10", "9.8", "9.6"]) {
  const ver = meta_json[`wasm32-wasi-ghc-${flavour}`].ghcSubdir
    .replaceAll("ghc-", "")
    .replaceAll("-wasm32-wasi", "");
  const x86_64_linux = {
    unknown_versioning: meta2ghcup(meta_json[`wasm32-wasi-ghc-${flavour}`]),
  };
  ghcup_metadata.ghcupDownloads.GHC[`wasm32-wasi-${ver}`] = {
    viTags: [],
    viArch: {
      A_64: {
        Linux_UnknownLinux: x86_64_linux,
        Linux_Alpine: x86_64_linux,
      },
    },
  };

  if (meta_json[`wasm32-wasi-ghc-gmp-aarch64-darwin-${flavour}`]) {
    ghcup_metadata.ghcupDownloads.GHC[`wasm32-wasi-${ver}`].viArch.A_ARM64 = {
      Darwin: {
        unknown_versioning: meta2ghcup(
          meta_json[`wasm32-wasi-ghc-gmp-aarch64-darwin-${flavour}`],
        ),
      },
    };
  }

  if (meta_json[`wasm32-wasi-ghc-gmp-x86_64-darwin-${flavour}`]) {
    ghcup_metadata.ghcupDownloads.GHC[`wasm32-wasi-${ver}`].viArch.A_64.Darwin =
      {
        unknown_versioning: meta2ghcup(
          meta_json[`wasm32-wasi-ghc-gmp-x86_64-darwin-${flavour}`],
        ),
      };
  }

  if (meta_json[`wasm32-wasi-ghc-gmp-aarch64-linux-${flavour}`]) {
    const aarch64_linux = {
      unknown_versioning: meta2ghcup(
        meta_json[`wasm32-wasi-ghc-gmp-aarch64-linux-${flavour}`],
      ),
    };
    ghcup_metadata.ghcupDownloads.GHC[
      `wasm32-wasi-${ver}`
    ].viArch.A_ARM64.Linux_UnknownLinux = aarch64_linux;
    ghcup_metadata.ghcupDownloads.GHC[
      `wasm32-wasi-${ver}`
    ].viArch.A_ARM64.Linux_Alpine = aarch64_linux;
  }
}

await Bun.write(
  "ghcup-wasm-0.0.9.yaml",
  Bun.YAML.stringify(ghcup_metadata, null, 2),
);
