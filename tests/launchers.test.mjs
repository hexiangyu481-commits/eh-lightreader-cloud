
import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {bridgeScript} from '../src/bridge.js';
test('both launchers use their original host, keep terms local until a direct click, and never prefetch',()=>{
 const mounted=[], listeners={};
 const searchBox={value:'☀ A&x=outside#测试'};
 const form={after(...nodes){mounted.push(...nodes);}};
 const elt=tag=>({tag,children:[],events:{},style:{},append(...xs){this.children.push(...xs)},addEventListener(k,f){this.events[k]=f;}});
 const document={head:{append(){}},createElement:elt,getElementById:()=>null,
  querySelectorAll(){return [];},
  querySelector(sel){return {'form.search':form,'#searchInput':searchBox}[sel]||null;},
  addEventListener(k,f){listeners[k]=f;}
 };
 runInNewContext(bridgeScript,{document,URL,fetch(){throw Error('no external request made by initialization or link setup')}});
 assert.ok(listeners.submit);
 assert.equal(mounted.length,2);assert.equal(mounted[1].tag,'details');
 const [source]=mounted[0].children;
 assert.equal(new URL(source.href).searchParams.get('f_search'),null);
 source.events.click();
 assert.equal(new URL(source.href).origin,'https://e-hentai.org');
 assert.equal(new URL(source.href).searchParams.get('f_search'),searchBox.value);
 const [ph,ya]=mounted[1].children[1].children;
 for(const [link,origin,path,param] of [[ph,'https://www.pornhub.com','/video/search','search'],[ya,'https://yandex.tm','/search/','text']]){
  assert.equal(link.href,origin+'/');assert.equal(link.target,'_blank');assert.equal(link.rel,'noopener noreferrer');
  link.events.click();
  const u=new URL(link.href);
  assert.equal(u.origin,origin);assert.equal(u.pathname,path);assert.equal(u.hash,'');
  assert.equal(u.searchParams.size,1);assert.equal(u.searchParams.get(param),searchBox.value);
 }
 searchBox.value='';ph.events.click();assert.equal(ph.href,'https://www.pornhub.com/');
});
