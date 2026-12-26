#!/usr/bin/env node
// Builds public/codex/index.html from the Codex source page plus the host bridge.
// The Codex layout and story data stay untouched; this only inserts small hooks so the
// app can add missing characters/abilities, route host tabs and draw the season dossier.
// Usage: node scripts/build-codex.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(resolve(root, p), "utf8");

let html = read("codex/codex.base.html");
const head = read("codex/bridge-head.js");
const body = read("codex/bridge.js") + "\n" + read("codex/bridge-carto.js") + "\n" + read("codex/bridge-atlas.js") + "\n" + read("codex/bridge-emblems.js") + "\n" + read("codex/bridge-cards.js") + "\n" + read("codex/bridge-gradient.js") + "\n" + read("codex/bridge-seal.js") + "\n" + read("codex/bridge-folio.js") + "\n" + read("codex/bridge-silk.js") + "\n" + read("codex/bridge-hud.js") + "\n" + read("codex/bridge-assign.js") + "\n" + read("codex/bridge-editor.js") + "\n" + read("codex/bridge-explore.js") + "\n" + read("codex/bridge-relics.js") + "\n" + read("codex/bridge-astral.js");
const css = read("codex/bridge.css") + "\n" + read("codex/bridge-atlas.css") + "\n" + read("codex/bridge-cards.css") + "\n" + read("codex/bridge-gradient.css") + "\n" + read("codex/bridge-seal.css") + "\n" + read("codex/bridge-folio.css") + "\n" + read("codex/bridge-silk.css") + "\n" + read("codex/bridge-hud.css") + "\n" + read("codex/bridge-editor.css") + "\n" + read("codex/bridge-explore.css") + "\n" + read("codex/bridge-relics.css") + "\n" + read("codex/bridge-astral.css") + "\n" + read("codex/bridge-emblems.css");

function patch(label, re, fn) {
  const next = html.replace(re, fn);
  if (next === html) throw new Error(`build-codex: hook "${label}" did not apply`);
  html = next;
}

// 1. head bridge runs before every Codex script
patch("head", /<script src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/d3/, (m) => `<script>\n${head}\n</script>\n${m}`);
// 1b. d3 is served from the app (public/codex/vendor, same 7.8.5 build) instead of cdnjs:
// a blocked or slow CDN held up the whole Codex boot, and offline readers lost it entirely.
patch("d3", /<script src="https:\/\/cdnjs\.cloudflare.com\/ajax\/libs\/d3\/7\.8\.5\/d3\.min\.js"><\/script>/, () => `<script src="/codex/vendor/d3.min.js"></script>`);
// 2. cast merge right after the cast table is declared
patch("cast", /(\nconst CAST = \[.*\];\n)/, (m) => `${m}try{window.__codexHook&&window.__codexHook("cast",{CAST:CAST})}catch(e){}\n`);
// 3. ability merge after every branch is declared
// (after the Codex's own guardian/canon additions, so its entries are known before ours)
patch("abilities", /\nconst clean=n=>n\.replace/, (m) => `\ntry{window.__codexHook&&window.__codexHook("abilities",{BR:BR,G:G,GLY:GLY,DEF:typeof DEF!=="undefined"?DEF:null,MOT:typeof MOT!=="undefined"?MOT:null})}catch(e){}${m}`);
// 3b. hook em/emA/emP so Relic Sigils, Astral & VFX Emblems, and the 25 Domain/Casting seals render everywhere in Codex
patch("em", /\nconst em=\(id,sz,st\)=>\{/, () => `\nlet em=(id,sz,st)=>{st=st||S.style;if(st==="relic"&&window.__codexRelic)return window.__codexRelic.em(id,sz);if(st==="astral"&&window.__codexAstral){const _b=BR.find(x=>x.id===id);return window.__codexAstral.em(id,sz,_b?_b.c1:"",_b?_b.c2:"",GLY[id]||"");}`);
patch("emA", /\nconst emA=\(k,sz,st,charName\)=>\{[^\n]*\};/, () => `\nlet emA=(k,sz,st,charName)=>{st=st||S.style;const _i=info(k);const _gd=(_i.gr&&_i.gr.gd&&S.gcrest!==false)?_i.gr.gd:null;const _cc=(charName&&window.__codexAstral&&window.__codexAstral.getCharAbilityColor)?window.__codexAstral.getCharAbilityColor(charName,_i.name):null;if(st==="relic"&&window.__codexRelic)return window.__codexRelic.emA(_i.name,_i.desc,_i.br.id,sz,powerOf(_i),charName);if(st==="astral"&&window.__codexAstral){const _ar=prng(hashS(_i.br.id+"|"+_i.name));const _am=pickMotif(_i.name,_i.desc,_i.br.id,_ar);return window.__codexAstral.emA(_i.name,_i.desc,_i.br.id,sz,powerOf(_i),_i.br.c1,_i.br.c2,(typeof MOT!=="undefined"&&MOT[_am])||"",charName);}if(!_gd&&window.__codexSigil){const _sg=window.__codexSigil.emA(_i.name,_i.desc,_i.br.id,sz,powerOf(_i),st,charName);if(_sg)return _sg;}const key=\`A|\${_gd?"G":st}|\${charName||""}|\${_cc?_cc.p+"_"+_cc.s:""}|\${k}|\${sz}\`;if(EC[key])return EC[key];const rng=prng(hashS(_i.br.id+"|"+_i.name));const m=pickMotif(_i.name,_i.desc,_i.br.id,rng);const lvl=powerOf(_i);const sty=_gd?"guardian":st;const o={sc:SCL[lvl],orn:lvl<3,flip:rng()<.3&&FLIPOK.has(m),swap:rng()<.22,lvl,sz,gd:_gd};let _svg=wrapSvg(sty,compose(sty,MOT[m],rng,o),sz,lvl);if(_cc){_svg=_svg.replace("<svg ",\`<svg style="--c1:\${_cc.p};--c2:\${_cc.s};" \`);}return EC[key]=_svg;};`);
patch("emP", /\nconst emP=\(m,lvl,sz,st\)=>\{/, () => `\nlet emP=(m,lvl,sz,st)=>{st=st||S.style;if(st==="relic"&&window.__codexRelic)return window.__codexRelic.emP(m,lvl,sz);if(st==="astral"&&window.__codexAstral)return window.__codexAstral.emP(m,lvl,sz,"","",(typeof MOT!=="undefined"&&MOT[m])||"");`);
// 3c. keep SVG bloodline nodes valid when Relic Sigils or Astral & VFX style is active
patch("blood-svg", /const x=cn\?emC\(cn,sz\):em\(HG\[n\.h\],sz\);/, () => `const x=(S.style==="relic"&&window.__codexRelic)?window.__codexRelic.renderSvg(window.__codexRelic.resolve(cn||n.n,n.t||"",HG[n.h]),sz):(S.style==="astral"&&window.__codexAstral)?window.__codexAstral.renderSvg(window.__codexAstral.pickShape(cn||n.n,n.t||"",HG[n.h]),window.__codexAstral.resolveColors(cn||n.n,n.t||"",HG[n.h]),sz,(cn||n.n)):(cn?emC(cn,sz):em(HG[n.h],sz));`);
// 4a. series catalogue merge (fill blank season titles, add missing series)
patch("series", /(\nconst SER0=\[.*\);)/, (m) => `${m}\ntry{window.__codexHook&&window.__codexHook("series",{SER0:SER0})}catch(e){}`);
// 4b. archive-only timeline events join the Chronicle before the edit layer snapshots it
patch("events", /\nconst BASE_EV=/, (m) => `\ntry{window.__codexHook&&window.__codexHook("events",{EV:EV,ERAS:ERAS})}catch(e){}${m}`);
// 4. extra host destinations in the dock
patch("tabs", /(\nconst NT=\[.*\];)/, (m) => `${m}\ntry{NT.push.apply(NT,window.__codexExtraTabs||[]);if(window.__codexLocalMap)NT.forEach(function(n){if(n[0]==="map")n[4]="local";});}catch(e){}`);
// 5. expose the dock router to the bridge + apply device-local reader spoiler shield in stAt
patch("api", /\nrender\(\);\n\}\)\(\);\n<\/script>\n<\/body>/, () => `\ntry{const _cxOrigStAt=stAt;stAt=function(n,pp){if(pp===undefined&&typeof window.__codexShieldCut==="function"){const sh=window.__codexShieldCut(EV);if(sh<Infinity){const p=S.pos==null?sh:Math.min(S.pos,sh);return _cxOrigStAt(n,p);}}return _cxOrigStAt(n,pp);};if(typeof primaryKey==="function"){const _cxOrigPK=primaryKey;window.__codexOrigPrimaryKey=_cxOrigPK;primaryKey=function(n){if(typeof window.__codexMainKey==="function"){try{const mk=window.__codexMainKey(n);if(mk)return mk;}catch(err){}}return _cxOrigPK(n);};}window.__codexMOT=typeof MOT!=="undefined"?MOT:null;window.__codexGLY=typeof GLY!=="undefined"?GLY:null;window.__codexPickMotif=typeof pickMotif==="function"?pickMotif:null;window.__codexClearEmblemCache=function(){try{Object.keys(EC).forEach(function(k){delete EC[k];});}catch(err){}};window.__codexApi={NT:NT,showTab:showTab,ntNow:ntNow,drawDock:drawDock,stAt:stAt,origStAt:_cxOrigStAt,editChar:typeof editChar==="function"?editChar:null,editOrg:typeof editOrg==="function"?editOrg:null,editEvent:typeof editEvent==="function"?editEvent:null,editStatus:typeof editStatus==="function"?editStatus:null,isAdm:typeof isAdm==="function"?isAdm:null,deathAt:DEATH_AT,returnAt:RETURN_AT,EV:EV,ERAS:ERAS,EVC:EVC,getCastNames:function(){return typeof CASTN!=="undefined"?CASTN.slice():[];},getHold:function(n){return typeof HOLD!=="undefined"?(HOLD[n]||[]):[];},getTab:function(){return tab;},getStyle:function(){return S.style;},getPos:function(){return S.pos;},getCe:function(){return S.ce;},setCe:function(i){S.ce=i;},render:function(){try{render.keep=false;}catch(err){}render();},setVs:function(a,b){vsA=a;vsB=b;S.vs=[a,b];}}}catch(e){}\nrender();\n})();\n</script>\n<style id="codex-host-css">\n${css}\n</style>\n<script id="codex-host-bridge">\n${body}\n</script>\n</body>`);

html = html.replace("<title>SCU Codex</title>", "<title>SCU Codex</title>\n<meta name=\"robots\" content=\"noindex\">");

const out = resolve(root, "public/codex/index.html");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`build-codex: wrote ${out} (${(html.length / 1024).toFixed(1)} KB)`);
