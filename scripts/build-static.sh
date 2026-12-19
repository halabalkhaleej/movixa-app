#!/bin/bash
# Builds the public, serverless copy of MOVIXA (site + player) for GitHub Pages.
# The admin panel and the API stay in the full app; they are stashed out of this build.
set -e
cd "$(dirname "$0")/.."
BASE_PATH="${BASE_PATH:-}"

rm -rf .static-stash && mkdir -p .static-stash
[ -d app/api ] && mv app/api .static-stash/api
[ -d app/admin ] && mv app/admin .static-stash/admin
[ -f app/robots.ts ] && mv app/robots.ts .static-stash/robots.ts
mv 'app/watch/[id]/page.tsx' .static-stash/watch-page.tsx
cp static-src/watch/page.tsx 'app/watch/[id]/page.tsx'
[ -f app/sitemap.ts ] && mv app/sitemap.ts .static-stash/sitemap.ts
[ -f public/robots.txt ] && mv public/robots.txt .static-stash/robots.txt.pub
[ -f public/sitemap.xml ] && mv public/sitemap.xml .static-stash/sitemap.xml.pub

node -e '
const fs=require("fs");
const idx=require("./content/index.json");
const base=(process.env.BASE_PATH||"")+"/";
fs.writeFileSync("public/robots.txt", "User-agent: *\nAllow: /\nDisallow: /list/\nSitemap: https://movixa.github.io"+base+"sitemap.xml\n");
const urls=["","search/","search/?kind=film","search/?kind=series",...idx.map(t=>"title/"+t.id+"/")];
const xml=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`+urls.map(u=>`  <url><loc>https://movixa.github.io${base}${u}</loc></url>`).join("\n")+`\n</urlset>`;
fs.writeFileSync("public/sitemap.xml", xml);
console.log("static robots + sitemap written:", urls.length, "urls");
'

cp next.config.ts .static-stash/next.config.ts

cat > next.config.ts <<CONF
import type { NextConfig } from 'next';

const basePath = process.env.BASE_PATH || '';
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: true },
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
};
export default nextConfig;
CONF

restore() {
  rm -rf app/api app/admin
  [ -d .static-stash/api ] && mv .static-stash/api app/api
  [ -d .static-stash/admin ] && mv .static-stash/admin app/admin
  [ -f .static-stash/robots.ts ] && mv .static-stash/robots.ts app/robots.ts
  [ -f .static-stash/watch-page.tsx ] && mv .static-stash/watch-page.tsx 'app/watch/[id]/page.tsx'
  [ -f .static-stash/sitemap.ts ] && mv .static-stash/sitemap.ts app/sitemap.ts
  [ -f .static-stash/robots.txt.pub ] && mv .static-stash/robots.txt.pub public/robots.txt || rm -f public/robots.txt
  [ -f .static-stash/sitemap.xml.pub ] && mv .static-stash/sitemap.xml.pub public/sitemap.xml || rm -f public/sitemap.xml
  cp .static-stash/next.config.ts next.config.ts
  rm -rf .static-stash
}
trap restore EXIT

BASE_PATH="$BASE_PATH" NEXT_PUBLIC_BASE_PATH="$BASE_PATH" npx next build
echo "static build complete → out/"
