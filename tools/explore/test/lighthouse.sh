#!/bin/bash
# Tek sayfa Lighthouse olcumu: XP_URL=http://127.0.0.1:8787 bash lighthouse.sh <ad> <adres yolu> <m|d>. Sonuclar ./lh klasorune yazilir.
set -u; mkdir -p lh; B=${XP_URL:-http://127.0.0.1:8787}
run(){ n=$1; u=$2; m=$3; x=""; [ $m = d ] && x="--preset=desktop"; npx lighthouse $B$u $x --quiet --output=json --output-path=lh/$n-$m.json --only-categories=performance,seo,accessibility,best-practices --chrome-flags="--headless --no-sandbox" >/dev/null 2>lh/$n-$m.err; node -e "const r=require('./lh/$n-$m.json');const a=r.audits;console.log('$n-$m',Object.values(r.categories).map(c=>c.id+':'+Math.round(c.score*100)).join(' '),'LCP',a['largest-contentful-paint'].displayValue,'CLS',a['cumulative-layout-shift'].displayValue,'TBT',a['total-blocking-time'].displayValue,'| kalan:',Object.values(a).filter(x=>r.categories.seo.auditRefs.concat(r.categories.accessibility.auditRefs).some(y=>y.id===x.id&&y.weight>0)&&x.score!==null&&x.score<1).map(x=>x.id).join())"; }
run "$@"
