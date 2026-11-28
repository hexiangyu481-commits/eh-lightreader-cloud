
import test from 'node:test';
import assert from 'node:assert/strict';
import cloud,{__testing} from '../src/index.js';
import {bridgeScript} from '../src/bridge.js';
test('same-origin href variations are accepted; arbitrary external URLs are not',()=>{
 const rows=__testing.searchEntries('<a href = //e-hentai.org/g/123/abc123/>Sample</a><a href="https://evil.example/g/123/abc123/">Bad</a>');
 assert.equal(rows.length,1);
 assert.equal(rows[0].gid,123);
});
test('upstream gates and genuine empty pages are distinguished without a second request',async()=>{
 const restore=globalThis.fetch;let called=0;
 const page=(content)=>new Response(content,{headers:{'content-type':'text/html'}});
 try{
  for(const [i,html,status,error,kind] of [
   [1,'<p>No hits found</p>',200,undefined],
   [2,'<html><title>Welcome</title></html>',502,'upstream_search_unrecognized','unexpected_html'],
   [3,'<html><p>Your IP address has been temporarily banned</p></html>',403,'upstream_access_denied'],
   [4,'<html><title>Content Warning</title></html>',403,'upstream_content_notice'],
   [5,' ',502,'upstream_search_unrecognized','empty_body'],
   [6,'<html><title>E-Hentai Galleries</title><input id="f_search"></html>',502,'upstream_search_unrecognized','site_shell'],
   [7,'This IP address has been temporarily banned due to an excessive request rate.',429,'upstream_rate_limited']]){
   globalThis.fetch=async()=>{called++;return page(html);};
   const r=await cloud.fetch(new Request('https://example.com/api/search?q=layout-recovery-'+i),{});
   const j=await r.json();assert.equal(r.status,status);assert.equal(j.error,error);assert.equal(j.page_type,kind);
   if(status===200)assert.equal(j.count,0);
  }
  assert.equal(called,7);
 }finally{globalThis.fetch=restore;}
});
test('browser recovery is same-origin for app requests and has explicit original-site links on failures',()=>{
 assert.doesNotThrow(()=>new Function(bridgeScript));
 assert.match(bridgeScript,/originalSearch\(q,category,page\)/);
 assert.match(bridgeScript,/const source=originalGallery\(x\)/);
 assert.doesNotMatch(bridgeScript,/translate|createElement\([\x27\x22]iframe/);
});

test('failure diagnostics are limited to fixed values and exclude private inputs',async()=>{
 const restore=globalThis.fetch;
 try{
  globalThis.fetch=async()=>new Response('Forbidden. private body marker.',{headers:{'content-type':'text/html'}});
  const r=await cloud.fetch(new Request('https://example.com/api/search?q=private-query-marker'),{});
  const d=await r.text();
  assert.doesNotMatch(d,/private body marker|private-query-marker|Forbidden/);
  assert.deepEqual(JSON.parse(d).diagnostic,{upstream_status:200,format:'text/html',encoding:'none_or_other',size:'small',body_hint:'access_policy'});
 }finally{globalThis.fetch=restore;}
});
