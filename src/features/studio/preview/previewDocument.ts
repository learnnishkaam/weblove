import sveltePreviewRuntimeCode from 'virtual:svelte-preview-runtime';
import { protectLoops } from '../../../lib/loopProtector';
import { transpileTypeScript } from '../../../lib/validator/tsCompiler';
import { compileTailwindCss } from '../../../lib/validator/tailwindRuntime';
import {
  compileSvelteComponent,
  isSvelteComponentSource,
  rewriteCompiledSvelteForSandbox
} from '../../../lib/validator/svelteRuntime';
import { executeSql, type SqlCell, type SqlDatabaseSeed } from '../../../lib/validator/sqlEngine';

export interface PreviewDocumentInput {
  html: string;
  css: string;
  js: string;
  language: 'js' | 'ts';
  documentTitle: string;
  isSvelte?: boolean;
  sqlSeed?: SqlDatabaseSeed;
  sqlParams?: SqlCell[];
}

const DEFAULT_BODY_STYLES = `
  body {
    margin: 8px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1e293b;
    background-color: #ffffff;
  }
`;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeInlineScript(code: string): string {
  return code.replace(/<\/script/gi, '<\\/script');
}

function extractDeclaredSymbols(source: string): string[] {
  const names = new Set<string>();
  const fnRe = /(?:^|\n)\s*(?:export\s+)?(?:async\s+)?function\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(([^)]*)\)/g;
  const classRe = /(?:^|\n)\s*(?:export\s+)?class\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g;

  const constFnRe =
    /(?:^|\n)\s*(?:export\s+)?(?:const|let)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*(?:async\s*)?\(([^)]*)\)\s*=>/g;

  let m: RegExpExecArray | null;

  while ((m = fnRe.exec(source)) !== null) {
    names.add(`${m[1]}(${m[2].trim()})`);
  }

  while ((m = classRe.exec(source)) !== null) {
    names.add(`class ${m[1]}`);
  }

  while ((m = constFnRe.exec(source)) !== null) {
    names.add(`${m[1]}(${m[2].trim()})`);
  }

  return Array.from(names).slice(0, 8);
}

function buildPreviewInstrumentationScript(): string {
  const parts = [
    '(function(){',
    'function makeMemStore(){var d={};return{getItem:function(k){return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null;},setItem:function(k,v){d[String(k)]=String(v);},removeItem:function(k){delete d[String(k)];},clear:function(){d={};},key:function(i){return Object.keys(d)[i]||null;},get length(){return Object.keys(d).length;}};}',
    'try{void window.localStorage;}catch(_){try{Object.defineProperty(window,"localStorage",{value:makeMemStore()});}catch(__){}}',
    'try{void window.sessionStorage;}catch(_){try{Object.defineProperty(window,"sessionStorage",{value:makeMemStore()});}catch(__){}}',
    '})();',
    'window.alert = function(m){console.log("[Preview alert]:", m);};',
    'window.confirm = function(){return false;};',
    'window.prompt = function(){return null;};',
    '(function(){',
    'function fmt(a){try{if(a instanceof Error)return a.stack||a.message;if(typeof a==="object"&&a!==null)return JSON.stringify(a);return String(a);}catch(_){return String(a);}}',
    '["log","warn","error","info"].forEach(function(lvl){',
    'var orig=console[lvl];',
    'console[lvl]=function(){',
    'var args=Array.prototype.slice.call(arguments).map(fmt).join(" ");',
    'try{window.parent.postMessage({source:"weblove-preview-console",level:lvl,text:args},"*");}catch(_){}',
    'if(typeof window.__WL_STAGE_LOG__==="function"){try{window.__WL_STAGE_LOG__(lvl,args);}catch(_){}}',
    'if(orig)orig.apply(console,arguments);',
    '};',
    '});',
    'console.table=function(data){var text=fmt(data);try{window.parent.postMessage({source:"weblove-preview-console",level:"info",text:text},"*");}catch(_){}if(typeof window.__WL_STAGE_LOG__==="function"){try{window.__WL_STAGE_LOG__("info",text);}catch(_){}}};',
    'window.addEventListener("error",function(ev){',
    'if(ev.message==="Script error."&&!ev.lineno&&!ev.error)return;',
    'var txt=(ev.message||"Runtime Error")+(ev.lineno?" (line "+ev.lineno+")":"");',
    'try{window.parent.postMessage({source:"weblove-preview-console",level:"error",text:txt},"*");}catch(_){}',
    'if(typeof window.__WL_STAGE_LOG__==="function"){try{window.__WL_STAGE_LOG__("error",txt);}catch(_){}}',
    '});',
    'window.addEventListener("unhandledrejection",function(ev){',
    'var txt="Unhandled Promise Rejection: "+fmt(ev.reason);',
    'try{window.parent.postMessage({source:"weblove-preview-console",level:"error",text:txt},"*");}catch(_){}',
    'if(typeof window.__WL_STAGE_LOG__==="function"){try{window.__WL_STAGE_LOG__("error",txt);}catch(_){}}',
    '});',
    'var origFetch=window.fetch;',
    'window.fetch=function(input,init){',
    'var url=typeof input==="string"?input:(input&&input.url?input.url:String(input));',
    'var method=((init&&init.method)||"GET").toUpperCase();',
    'var reqHeaders={};',
    'try{if(init&&init.headers){if(typeof init.headers.forEach==="function"){init.headers.forEach(function(v,k){reqHeaders[k]=v;});}else{Object.keys(init.headers).forEach(function(k){reqHeaders[k]=String(init.headers[k]);});}}}catch(_){}',
    'var reqBody=init&&init.body!=null?String(init.body):null;',
    'var started=Date.now();',
    'var notify=function(status,statusText,resHeaders,resBody){try{window.parent.postMessage({source:"weblove-preview-devtools",kind:"network",entry:{method:method,url:url,status:status,statusText:statusText,durationMs:Math.max(1,Date.now()-started),requestHeaders:reqHeaders,requestBody:reqBody,responseHeaders:resHeaders,responseBody:resBody}},"*");}catch(_){}};',
    'if(url.indexOf("/api/")===0||url.indexOf("https://api.haydermuhib.me/")===0){',
    'var bodyStr=JSON.stringify({ok:true,offlineMock:true,method:method,url:url});',
    'notify(200,"OK",{"content-type":"application/json"},bodyStr);',
    'return Promise.resolve(new Response(bodyStr,{status:200,headers:{"Content-Type":"application/json"}}));',
    '}',
    'if(!origFetch){notify(0,"Offline",{},"");return Promise.reject(new Error("fetch unavailable"));}',
    'return origFetch.apply(this,arguments).then(function(res){',
    'var clone=res.clone();',
    'var rh={};try{res.headers.forEach(function(v,k){rh[k]=v;});}catch(_){}',
    'clone.text().then(function(txt){notify(res.status,res.statusText||"",rh,txt.slice(0,500));}).catch(function(){notify(res.status,res.statusText||"",rh,"");});',
    'return res;',
    '},function(err){notify(0,"Network Error",{},String(err));throw err;});',
    '};',
    'function sendSnapshot(){',
    'try{',
    'var nodes=[];var idx=0;',
    'function walk(el,depth){if(!el||idx>45)return;var tag=el.tagName?el.tagName.toLowerCase():"";if(tag==="script"||tag==="style")return;var cs=window.getComputedStyle?window.getComputedStyle(el):null;var rect=el.getBoundingClientRect?el.getBoundingClientRect():{width:0,height:0};var txt="";for(var i=0;i<el.childNodes.length;i++){if(el.childNodes[i].nodeType===3){txt+=(el.childNodes[i].textContent||"").trim();if(txt)break;}}nodes.push({id:"n"+(idx++),tag:tag,domId:el.id||"",classes:typeof el.className==="string"?el.className.trim():"",text:txt.slice(0,32),depth:depth,styles:{display:cs?cs.display:"block",position:cs?cs.position:"static",color:cs?cs.color:"",backgroundColor:cs?cs.backgroundColor:"",fontSize:cs?cs.fontSize:"",width:Math.round(rect.width)+"px",height:Math.round(rect.height)+"px",margin:cs?cs.margin:"0px",border:cs?cs.borderWidth:"0px",padding:cs?cs.padding:"0px"}});for(var c=0;c<el.children.length;c++){walk(el.children[c],depth+1);}}',
    'if(document.body){for(var b=0;b<document.body.children.length;b++){walk(document.body.children[b],0);}}',
    'function readStore(st){var out=[];try{for(var i=0;i<st.length;i++){var k=st.key(i);if(k!==null)out.push({key:k,value:String(st.getItem(k)||"")});}}catch(_){}return out;}',
    'var cookies=[];try{if(document.cookie){document.cookie.split(";").forEach(function(p){var eq=p.indexOf("=");if(eq>0)cookies.push({key:p.slice(0,eq).trim(),value:p.slice(eq+1).trim()});});}}catch(_){}',
    'window.parent.postMessage({source:"weblove-preview-devtools",kind:"snapshot",nodes:nodes,storage:{localStorage:readStore(window.localStorage),sessionStorage:readStore(window.sessionStorage),cookies:cookies}},"*");',
    '}catch(_){}',
    '}',
    'window.addEventListener("load",function(){setTimeout(sendSnapshot,40);});',
    'setTimeout(sendSnapshot,180);',
    '})();'
  ];

  return '<scr' + 'ipt>' + parts.join('') + '</scr' + 'ipt>';
}

function buildSveltePreviewDocument(
  source: string,
  css: string,
  originHref: string,
  instrumentationShim: string,
  documentTitle: string
): string {
  const compiled = compileSvelteComponent(source, { css: 'injected' });
  const extraCss = css ? compileTailwindCss(source, css) : '';
  const extraStyles = extraCss ? `<style id="user-styles">${extraCss}</style>` : '';

  if (!compiled.passed) {
    const cleanErr = escapeHtml(compiled.error || 'Svelte 5 compilation failed.');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${originHref}
  <title>${escapeHtml(documentTitle || 'Svelte 5 Preview')}</title>
  <style>
    body { margin: 0; padding: 16px; background: #0a0c10; color: #e4e4e7; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
    .err-card { border: 1px solid #7f1d1d; background: #1c1014; border-radius: 10px; padding: 14px; }
    .err-head { color: #f87171; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; font-size: 11px; margin-bottom: 8px; }
    pre { margin: 0; white-space: pre-wrap; word-break: break-word; color: #fecaca; line-height: 1.5; }
  </style>
  ${instrumentationShim}
</head>
<body>
  <div class="err-card">
    <div class="err-head">Svelte 5 Compiler Diagnostic</div>
    <pre>${cleanErr}</pre>
  </div>
</body>
</html>`;
  }

  const sandboxJs = protectLoops(rewriteCompiledSvelteForSandbox(compiled.jsCode));

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${originHref}
  <title>${escapeHtml(documentTitle || 'Svelte 5 Live Preview')}</title>
  <style id="base-styles">
    ${DEFAULT_BODY_STYLES}
    body { padding: 12px; margin: 0; }
    button { font-family: inherit; cursor: pointer; }
  </style>
  ${extraStyles}
  ${instrumentationShim}
</head>
<body>
  <div id="svelte-app"></div>
  <scr${'ipt'}>${escapeInlineScript(sveltePreviewRuntimeCode)}</scr${'ipt'}>
  <scr${'ipt'}>
    try {
      ${escapeInlineScript(sandboxJs)}
    } catch (e) {
      console.error("[Svelte Preview Error]:", e);
      var appEl = document.getElementById("svelte-app");
      if (appEl) {
        appEl.innerHTML = '<pre style="color:#dc2626;font-family:monospace;font-size:12px;white-space:pre-wrap;">' + String(e && e.message ? e.message : e) + '</pre>';
      }
    }
  </scr${'ipt'}>
</body>
</html>`;
}

function buildScriptOnlyPreviewDocument(
  rawJs: string,
  safeJs: string,
  language: 'js' | 'ts',
  originHref: string,
  instrumentationShim: string,
  documentTitle: string
): string {
  const symbols = extractDeclaredSymbols(rawJs);
  const langLabel = language === 'ts' ? 'TypeScript 5' : 'JavaScript ES2022';

  const symbolChips = symbols.length
    ? symbols
        .map((sym) => `<span class="sym-chip">${escapeHtml(sym)}</span>`)
        .join('')
    : '<span class="sym-empty">No top-level functions declared yet</span>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${originHref}
  <title>${escapeHtml(documentTitle || 'Runtime Output')}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 14px;
      background: #0a0c10;
      color: #e4e4e7;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      line-height: 1.5;
    }
    .hdr {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-bottom: 10px;
      border-bottom: 1px solid #1e232c;
      margin-bottom: 10px;
    }
    .hdr-title { display: flex; align-items: center; gap: 7px; font-weight: 700; color: #f4f4f5; font-size: 11.5px; }
    .dot { width: 8px; height: 8px; border-radius: 999px; background: #10b981; display: inline-block; }
    .badge { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 6px; background: #181c24; border: 1px solid #272d38; color: #93c5fd; }
    .section-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #71717a; margin: 10px 0 6px; font-weight: 700; }
    .syms { display: flex; flex-wrap: wrap; gap: 6px; }
    .sym-chip { background: #11161f; border: 1px solid #232b38; color: #a5f3fc; padding: 3px 8px; border-radius: 6px; font-size: 11px; }
    .sym-empty { color: #71717a; font-size: 11px; font-style: italic; }
    #live-console {
      background: #0d1015;
      border: 1px solid #1e232c;
      border-radius: 8px;
      padding: 10px;
      min-height: 76px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .log-row { display: flex; gap: 8px; word-break: break-word; white-space: pre-wrap; }
    .log-idx { color: #52525b; user-select: none; min-width: 18px; text-align: right; }
    .log-log, .log-info { color: #6ee7b7; }
    .log-warn { color: #fcd34d; }
    .log-error { color: #fda4af; font-weight: 700; }
    .placeholder { color: #71717a; font-size: 11px; }
  </style>
  <scr${'ipt'}>
    (function(){
      var count = 0;
      window.__WL_STAGE_LOG__ = function(level, text) {
        var box = document.getElementById('live-console');
        if (!box) return;
        var ph = box.querySelector('.placeholder');
        if (ph) ph.remove();
        count += 1;
        var row = document.createElement('div');
        row.className = 'log-row log-' + level;
        var idx = document.createElement('span');
        idx.className = 'log-idx';
        idx.textContent = String(count);
        var msg = document.createElement('span');
        msg.textContent = text;
        row.appendChild(idx);
        row.appendChild(msg);
        box.appendChild(row);
      };
    })();
  </scr${'ipt'}>
  ${instrumentationShim}
</head>
<body>
  <div class="hdr">
    <div class="hdr-title"><span class="dot"></span><span>Live Script Sandbox</span></div>
    <span class="badge">${langLabel}</span>
  </div>
  <div class="section-label">Defined Symbols</div>
  <div class="syms">${symbolChips}</div>
  <div class="section-label">Console Output</div>
  <div id="live-console">
    <div class="placeholder">Ready. Press Run Tests (Ctrl+Enter) to grade your code, or add console.log(...) to inspect values live.</div>
  </div>
  <scr${'ipt'}>
    try {
      ${escapeInlineScript(safeJs)}
    } catch (e) {
      console.error("[Preview Error]:", e);
    }
  </scr${'ipt'}>
</body>
</html>`;
}

function buildSqlPreviewDocument(
  rawSql: string,
  sqlSeed: SqlDatabaseSeed,
  sqlParams: SqlCell[] | undefined,
  originHref: string,
  instrumentationShim: string,
  documentTitle: string
): string {
  const res = executeSql(rawSql, sqlSeed, sqlParams || []);

  const tableSummary = Object.entries(sqlSeed.tables)
    .map(([name, rows]) => `${name} (${rows.length})`)
    .join(' · ');

  let bodyHtml: string;

  if (!res.ok) {
    bodyHtml = `<div class="err-card"><div class="err-head">SQL Diagnostic</div><pre>${escapeHtml(res.error || 'SQL execution failed')}</pre></div>`;
  } else {
    const headerRow = res.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('');

    const dataRows =
      res.rows.length > 0
        ? res.rows
            .map(
              (row) =>
                `<tr>${res.columns
                  .map((col) => {
                    const v = row[col];

                    return v === null || v === undefined
                      ? '<td class="null-cell">NULL</td>'
                      : `<td>${escapeHtml(String(v))}</td>`;
                  })
                  .join('')}</tr>`
            )
            .join('')
        : `<tr><td colspan="${Math.max(1, res.columns.length)}" class="empty-cell">0 rows returned</td></tr>`;

    const planHtml = res.plan ? `<span class="plan-badge">${escapeHtml(res.plan)}</span>` : '';

    const isWriteStmt =
      res.statementType === 'INSERT' ||
      res.statementType === 'UPDATE' ||
      res.statementType === 'DELETE';

    const stmtBadge =
      isWriteStmt && res.statementType
        ? `<span class="stmt-badge">${escapeHtml(res.statementType)} · ${res.affectedRows} affected</span>`
        : '';

    const paramsHtml =
      sqlParams && sqlParams.length > 0
        ? `<div class="params-row">${sqlParams
            .map((val, idx) => `<span class="param-chip">$${idx + 1} = ${escapeHtml(JSON.stringify(val))}</span>`)
            .join('')}</div>`
        : '';

    bodyHtml = `
      ${paramsHtml}
      <div class="meta-row">
        <div class="meta-left">
          <span class="row-count">${res.rows.length} row${res.rows.length === 1 ? '' : 's'}</span>
          ${stmtBadge}
        </div>
        ${planHtml}
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr>${headerRow}</tr></thead>
          <tbody>${dataRows}</tbody>
        </table>
      </div>
    `;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${originHref}
  <title>${escapeHtml(documentTitle || 'Offline SQL Engine')}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 14px; background: #0a0c10; color: #e4e4e7; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
    .hdr { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 10px; border-bottom: 1px solid #1e232c; margin-bottom: 10px; }
    .hdr-title { display: flex; align-items: center; gap: 7px; font-weight: 700; color: #f4f4f5; font-size: 11.5px; }
    .dot { width: 8px; height: 8px; border-radius: 999px; background: #38bdf8; display: inline-block; }
    .schema { font-size: 10.5px; color: #94a3b8; }
    .meta-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; flex-wrap: wrap; }
    .meta-left { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .row-count { font-size: 11px; font-weight: 700; color: #34d399; }
    .stmt-badge { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 6px; background: #172554; border: 1px solid #1d4ed8; color: #bfdbfe; }
    .params-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
    .param-chip { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 6px; background: #14221a; border: 1px solid #065f46; color: #6ee7b7; }
    .plan-badge { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 6px; background: #111827; border: 1px solid #1e3a8a; color: #7dd3fc; }
    .table-wrap { overflow-x: auto; border: 1px solid #1e232c; border-radius: 8px; background: #0d1015; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th { padding: 7px 10px; background: #11161f; color: #93c5fd; font-size: 11px; border-bottom: 1px solid #1e232c; }
    td { padding: 7px 10px; border-bottom: 1px solid #181c24; color: #f4f4f5; font-size: 11.5px; }
    tr:last-child td { border-bottom: none; }
    .null-cell { color: #71717a; font-style: italic; }
    .empty-cell { color: #71717a; font-style: italic; text-align: center; padding: 14px; }
    .err-card { border: 1px solid #7f1d1d; background: #1c1014; border-radius: 10px; padding: 12px; }
    .err-head { color: #f87171; font-weight: 700; text-transform: uppercase; font-size: 10.5px; margin-bottom: 6px; }
    pre { margin: 0; white-space: pre-wrap; word-break: break-word; color: #fecaca; }
  </style>
  ${instrumentationShim}
</head>
<body>
  <div class="hdr">
    <div class="hdr-title"><span class="dot"></span><span>Offline SQL Result Table</span></div>
    <span class="schema">${escapeHtml(tableSummary)}</span>
  </div>
  ${bodyHtml}
</body>
</html>`;
}

export function buildPreviewDocument({
  html,
  css,
  js,
  language,
  documentTitle,
  isSvelte = false,
  sqlSeed,
  sqlParams
}: PreviewDocumentInput): string {
  const originHref =
    typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
      ? `<base href="${window.location.origin}/">`
      : '';

  const instrumentationShim = buildPreviewInstrumentationScript();

  if (sqlSeed) {
    return buildSqlPreviewDocument(js || '', sqlSeed, sqlParams, originHref, instrumentationShim, documentTitle);
  }

  if (html && html.trim() && (isSvelte || isSvelteComponentSource(html))) {
    return buildSveltePreviewDocument(html, css || '', originHref, instrumentationShim, documentTitle);
  }

  const executableJs = js && language === 'ts' ? transpileTypeScript(js) : (js || '');
  const safeJs = protectLoops(executableJs);

  if (!html.trim() && !css.trim() && js.trim()) {
    return buildScriptOnlyPreviewDocument(
      js,
      safeJs,
      language,
      originHref,
      instrumentationShim,
      documentTitle
    );
  }

  const compiledCss = css ? compileTailwindCss(html || '', css) : '';
  const userStyles = compiledCss ? '<st' + 'yle id="user-styles">' + compiledCss + '</st' + 'yle>' : '';
  const baseStyles = '<st' + 'yle id="base-styles">' + DEFAULT_BODY_STYLES + '</st' + 'yle>';

  const scriptBlock = js
    ? '<scr' + 'ipt>try {\n' + escapeInlineScript(safeJs) + '\n} catch(e) { console.error("[Preview Error]:", e); }</scr' + 'ipt>'
    : '';

  if (html && (html.includes('<html') || html.includes('<!DOCTYPE') || html.includes('<head'))) {
    let doc = html;
    const combinedHead = `${originHref}${baseStyles}${userStyles}${instrumentationShim}`;

    if (doc.includes('</head>')) {
      doc = doc.replace('</head>', `${combinedHead}</head>`);
    } else if (doc.includes('<body')) {
      doc = doc.replace(/<body[^>]*>/i, `$&${combinedHead}`);
    } else {
      doc = `${combinedHead}${doc}`;
    }

    if (doc.includes('</body>')) {
      doc = doc.replace('</body>', `${scriptBlock}</body>`);
    } else {
      doc = `${doc}${scriptBlock}`;
    }

    return doc;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${originHref}
  ${documentTitle ? `<title>${escapeHtml(documentTitle)}</title>` : ''}
  ${baseStyles}
  ${userStyles}
  ${instrumentationShim}
</head>
<body>
  ${html || ''}
  ${scriptBlock}
</body>
</html>`;
}
