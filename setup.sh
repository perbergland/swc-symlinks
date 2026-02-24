#!/bin/bash
cd "$(dirname "$0")"
rm -f server/source.ts
ln -s ../shared/source.ts server/source.ts
echo "Symlink created: server/source.ts -> ../shared/source.ts"
ls -la server/source.ts
