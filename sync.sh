#! /bin/bash

source .env

wget --no-verbose --tries 3 --timeout 3 --force-directories --input-file "packs/ver" --header "Cookie: lsid=$LEGION_LSID"

if [[ ${LEGION_SCRIPTS} = 1 ]]; then
  wget --no-verbose --tries 3 --timeout 3 --force-directories --input-file "packs/scripts" --header "Cookie: lsid=$LEGION_LSID"
fi

if [[ ${LEGION_STYLES} = 1 ]]; then
  wget --no-verbose --tries 3 --timeout 3 --force-directories --input-file "packs/styles" --header "Cookie: lsid=$LEGION_LSID"
fi

if [[ ${LEGION_MEDIA} = 1 ]]; then
  wget --no-verbose --tries 3 --timeout 3 --force-directories --input-file "packs/media" --header "Cookie: lsid=$LEGION_LSID"
fi

if [[ ${LEGION_CONFIGS} = 1 ]]; then
  wget --no-verbose --tries 3 --timeout 3 --force-directories --input-file "packs/configs" --header "Cookie: lsid=$LEGION_LSID"
fi

if [[ ${LEGION_PAGES} = 1 ]]; then
  wget --no-verbose --tries 3 --timeout 3 --force-directories --input-file "packs/pages" --header "Cookie: lsid=$LEGION_LSID"
fi

  biome check --config-path="biome.json" --write ./legiongame.gg