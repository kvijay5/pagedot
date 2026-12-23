"use strict";(()=>{var fe="[modern-screenshot]",D=typeof window<"u",Re=D&&"Worker"in window,Xt=D&&"atob"in window,qt=D&&"btoa"in window,ee=D?window.navigator?.userAgent:"",me=ee.includes("Chrome"),X=ee.includes("AppleWebKit")&&!me,te=ee.includes("Firefox"),Pe=e=>e&&"__CONTEXT__"in e,Ie=e=>e.constructor.name==="CSSFontFaceRule",Me=e=>e.constructor.name==="CSSImportRule",$e=e=>e.constructor.name==="CSSLayerBlockRule",k=e=>e.nodeType===1,H=e=>typeof e.className=="object",ge=e=>e.tagName==="image",Le=e=>e.tagName==="use",_=e=>k(e)&&typeof e.style<"u"&&!H(e),Ue=e=>e.nodeType===8,Be=e=>e.nodeType===3,L=e=>e.tagName==="IMG",q=e=>e.tagName==="VIDEO",_e=e=>e.tagName==="CANVAS",Oe=e=>e.tagName==="TEXTAREA",We=e=>e.tagName==="INPUT",He=e=>e.tagName==="STYLE",ze=e=>e.tagName==="SCRIPT",je=e=>e.tagName==="SELECT",Xe=e=>e.tagName==="SLOT",qe=e=>e.tagName==="IFRAME",Ve=(...e)=>console.warn(fe,...e);function Ye(e){let t=e?.createElement?.("canvas");return t&&(t.height=t.width=1),!!t&&"toDataURL"in t&&!!t.toDataURL("image/webp").includes("image/webp")}var Q=e=>e.startsWith("data:");function he(e,t){if(e.match(/^[a-z]+:\/\//i))return e;if(D&&e.match(/^\/\//))return window.location.protocol+e;if(e.match(/^[a-z]+:/i)||!D)return e;let n=V().implementation.createHTMLDocument(),r=n.createElement("base"),a=n.createElement("a");return n.head.appendChild(r),n.body.appendChild(a),t&&(r.href=t),a.href=e,a.href}function V(e){return(e&&k(e)?e?.ownerDocument:e)??window.document}var Y="http://www.w3.org/2000/svg";function Ge(e,t,n){let r=V(n).createElementNS(Y,"svg");return r.setAttributeNS(null,"width",e.toString()),r.setAttributeNS(null,"height",t.toString()),r.setAttributeNS(null,"viewBox",`0 0 ${e} ${t}`),r}function Ke(e,t){let n=new XMLSerializer().serializeToString(e);return t&&(n=n.replace(/[\u0000-\u0008\v\f\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu,"")),`data:image/svg+xml;charset=utf-8,${encodeURIComponent(n)}`}function Je(e,t){return new Promise((n,r)=>{let a=new FileReader;a.onload=()=>n(a.result),a.onerror=()=>r(a.error),a.onabort=()=>r(new Error(`Failed read blob to ${t}`)),t==="dataUrl"?a.readAsDataURL(e):t==="arrayBuffer"&&a.readAsArrayBuffer(e)})}var Qe=e=>Je(e,"dataUrl");function $(e,t){let n=V(t).createElement("img");return n.decoding="sync",n.loading="eager",n.src=e,n}function O(e,t){return new Promise(n=>{let{timeout:r,ownerDocument:a,onError:i,onWarn:s}=t??{},o=typeof e=="string"?$(e,V(a)):e,d=null,c=null;function l(){n(o),d&&clearTimeout(d),c?.()}if(r&&(d=setTimeout(l,r)),q(o)){let f=o.currentSrc||o.src;if(!f)return o.poster?O(o.poster,t).then(n):l();if(o.readyState>=2)return l();let p=l,u=g=>{s?.("Failed video load",f,g),i?.(g),l()};c=()=>{o.removeEventListener("loadeddata",p),o.removeEventListener("error",u)},o.addEventListener("loadeddata",p,{once:!0}),o.addEventListener("error",u,{once:!0})}else{let f=ge(o)?o.href.baseVal:o.currentSrc||o.src;if(!f)return l();let p=async()=>{if(L(o)&&"decode"in o)try{await o.decode()}catch(g){s?.("Failed to decode image, trying to render anyway",o.dataset.originalSrc||f,g)}l()},u=g=>{s?.("Failed image load",o.dataset.originalSrc||f,g),l()};if(L(o)&&o.complete)return p();c=()=>{o.removeEventListener("load",p),o.removeEventListener("error",u)},o.addEventListener("load",p,{once:!0}),o.addEventListener("error",u,{once:!0})}})}async function Ze(e,t){_(e)&&(L(e)||q(e)?await O(e,t):await Promise.all(["img","video"].flatMap(n=>Array.from(e.querySelectorAll(n)).map(r=>O(r,t)))))}var we=(function(){let t=0,n=()=>`0000${(Math.random()*36**4<<0).toString(36)}`.slice(-4);return()=>(t+=1,`u${n()}${t}`)})();function be(e){return e?.split(",").map(t=>t.trim().replace(/"|'/g,"").toLowerCase()).filter(Boolean)}var se=0;function et(e){let t=`${fe}[#${se}]`;return se++,{time:n=>e&&console.time(`${t} ${n}`),timeEnd:n=>e&&console.timeEnd(`${t} ${n}`),warn:(...n)=>e&&Ve(...n)}}function tt(e){return{cache:e?"no-cache":"force-cache"}}async function ye(e,t){return Pe(e)?e:nt(e,{...t,autoDestruct:!0})}async function nt(e,t){let{scale:n=1,workerUrl:r,workerNumber:a=1}=t||{},i=!!t?.debug,s=t?.features??!0,o=e.ownerDocument??(D?window.document:void 0),d=e.ownerDocument?.defaultView??(D?window:void 0),c=new Map,l={width:0,height:0,quality:1,type:"image/png",scale:n,backgroundColor:null,style:null,filter:null,maximumCanvasSize:0,timeout:3e4,progress:null,debug:i,fetch:{requestInit:tt(t?.fetch?.bypassingCache),placeholderImage:"data:image/png;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",bypassingCache:!1,...t?.fetch},fetchFn:null,font:{},drawImageInterval:100,workerUrl:null,workerNumber:a,onCloneEachNode:null,onCloneNode:null,onEmbedNode:null,onCreateForeignObjectSvg:null,includeStyleProperties:null,autoDestruct:!1,...t,__CONTEXT__:!0,log:et(i),node:e,ownerDocument:o,ownerWindow:d,dpi:n===1?null:96*n,svgStyleElement:Ee(o),svgDefsElement:o?.createElementNS(Y,"defs"),svgStyles:new Map,defaultComputedStyles:new Map,workers:[...Array.from({length:Re&&r&&a?a:0})].map(()=>{try{let u=new Worker(r);return u.onmessage=async g=>{let{url:m,result:b}=g.data;b?c.get(m)?.resolve?.(b):c.get(m)?.reject?.(new Error(`Error receiving message from worker: ${m}`))},u.onmessageerror=g=>{let{url:m}=g.data;c.get(m)?.reject?.(new Error(`Error receiving message from worker: ${m}`))},u}catch(u){return l.log.warn("Failed to new Worker",u),null}}).filter(Boolean),fontFamilies:new Map,fontCssTexts:new Map,acceptOfImage:`${[Ye(o)&&"image/webp","image/svg+xml","image/*","*/*"].filter(Boolean).join(",")};q=0.8`,requests:c,drawImageCount:0,tasks:[],features:s,isEnable:u=>u==="restoreScrollPosition"?typeof s=="boolean"?!1:s[u]??!1:typeof s=="boolean"?s:s[u]??!0,shadowRoots:[]};l.log.time("wait until load"),await Ze(e,{timeout:l.timeout,onWarn:l.log.warn}),l.log.timeEnd("wait until load");let{width:f,height:p}=rt(e,l);return l.width=f,l.height=p,l}function Ee(e){if(!e)return;let t=e.createElement("style"),n=t.ownerDocument.createTextNode(`
.______background-clip--text {
  background-clip: text;
  -webkit-background-clip: text;
}
`);return t.appendChild(n),t}function rt(e,t){let{width:n,height:r}=t;if(k(e)&&(!n||!r)){let a=e.getBoundingClientRect();n=n||a.width||Number(e.getAttribute("width"))||0,r=r||a.height||Number(e.getAttribute("height"))||0}return{width:n,height:r}}async function ot(e,t){let{log:n,timeout:r,drawImageCount:a,drawImageInterval:i}=t;n.time("image to canvas");let s=await O(e,{timeout:r,onWarn:t.log.warn}),{canvas:o,context2d:d}=it(e.ownerDocument,t),c=()=>{try{d?.drawImage(s,0,0,o.width,o.height)}catch(l){t.log.warn("Failed to drawImage",l)}};if(c(),t.isEnable("fixSvgXmlDecode"))for(let l=0;l<a;l++)await new Promise(f=>{setTimeout(()=>{d?.clearRect(0,0,o.width,o.height),c(),f()},l+i)});return t.drawImageCount=0,n.timeEnd("image to canvas"),o}function it(e,t){let{width:n,height:r,scale:a,backgroundColor:i,maximumCanvasSize:s}=t,o=e.createElement("canvas");o.width=Math.floor(n*a),o.height=Math.floor(r*a),o.style.width=`${n}px`,o.style.height=`${r}px`,s&&(o.width>s||o.height>s)&&(o.width>s&&o.height>s?o.width>o.height?(o.height*=s/o.width,o.width=s):(o.width*=s/o.height,o.height=s):o.width>s?(o.height*=s/o.width,o.width=s):(o.width*=s/o.height,o.height=s));let d=o.getContext("2d");return d&&i&&(d.fillStyle=i,d.fillRect(0,0,o.width,o.height)),{canvas:o,context2d:d}}function xe(e,t){if(e.ownerDocument)try{let i=e.toDataURL();if(i!=="data:,")return $(i,e.ownerDocument)}catch(i){t.log.warn("Failed to clone canvas",i)}let n=e.cloneNode(!1),r=e.getContext("2d"),a=n.getContext("2d");try{return r&&a&&a.putImageData(r.getImageData(0,0,e.width,e.height),0,0),n}catch(i){t.log.warn("Failed to clone canvas",i)}return n}function at(e,t){try{if(e?.contentDocument?.documentElement)return ne(e.contentDocument.documentElement,t)}catch(n){t.log.warn("Failed to clone iframe",n)}return e.cloneNode(!1)}function st(e){let t=e.cloneNode(!1);return e.currentSrc&&e.currentSrc!==e.src&&(t.src=e.currentSrc,t.srcset=""),t.loading==="lazy"&&(t.loading="eager"),t}async function lt(e,t){if(e.ownerDocument&&!e.currentSrc&&e.poster)return $(e.poster,e.ownerDocument);let n=e.cloneNode(!1);n.crossOrigin="anonymous",e.currentSrc&&e.currentSrc!==e.src&&(n.src=e.currentSrc);let r=n.ownerDocument;if(r){let a=!0;if(await O(n,{onError:()=>a=!1,onWarn:t.log.warn}),!a)return e.poster?$(e.poster,e.ownerDocument):n;n.currentTime=e.currentTime,await new Promise(s=>{n.addEventListener("seeked",s,{once:!0})});let i=r.createElement("canvas");i.width=e.offsetWidth,i.height=e.offsetHeight;try{let s=i.getContext("2d");s&&s.drawImage(n,0,0,i.width,i.height)}catch(s){return t.log.warn("Failed to clone video",s),e.poster?$(e.poster,e.ownerDocument):n}return xe(i,t)}return n}function ct(e,t){return _e(e)?xe(e,t):qe(e)?at(e,t):L(e)?st(e):q(e)?lt(e,t):e.cloneNode(!1)}function dt(e){let t=e.sandbox;if(!t){let{ownerDocument:n}=e;try{n&&(t=n.createElement("iframe"),t.id=`__SANDBOX__${we()}`,t.width="0",t.height="0",t.style.visibility="hidden",t.style.position="fixed",n.body.appendChild(t),t.srcdoc='<!DOCTYPE html><meta charset="UTF-8"><title></title><body>',e.sandbox=t)}catch(r){e.log.warn("Failed to getSandBox",r)}}return t}var ut=["width","height","-webkit-text-fill-color"],pt=["stroke","fill"];function Se(e,t,n){let{defaultComputedStyles:r}=n,a=e.nodeName.toLowerCase(),i=H(e)&&a!=="svg",s=i?pt.map(m=>[m,e.getAttribute(m)]).filter(([,m])=>m!==null):[],o=[i&&"svg",a,s.map((m,b)=>`${m}=${b}`).join(","),t].filter(Boolean).join(":");if(r.has(o))return r.get(o);let c=dt(n)?.contentWindow;if(!c)return new Map;let l=c?.document,f,p;i?(f=l.createElementNS(Y,"svg"),p=f.ownerDocument.createElementNS(f.namespaceURI,a),s.forEach(([m,b])=>{p.setAttributeNS(null,m,b)}),f.appendChild(p)):f=p=l.createElement(a),p.textContent=" ",l.body.appendChild(f);let u=c.getComputedStyle(p,t),g=new Map;for(let m=u.length,b=0;b<m;b++){let y=u.item(b);ut.includes(y)||g.set(y,u.getPropertyValue(y))}return l.body.removeChild(f),r.set(o,g),g}function ve(e,t,n){let r=new Map,a=[],i=new Map;if(n)for(let o of n)s(o);else for(let o=e.length,d=0;d<o;d++){let c=e.item(d);s(c)}for(let o=a.length,d=0;d<o;d++)i.get(a[d])?.forEach((c,l)=>r.set(l,c));function s(o){let d=e.getPropertyValue(o),c=e.getPropertyPriority(o),l=o.lastIndexOf("-"),f=l>-1?o.substring(0,l):void 0;if(f){let p=i.get(f);p||(p=new Map,i.set(f,p)),p.set(o,[d,c])}t.get(o)===d&&!c||(f?a.push(f):r.set(o,[d,c]))}return r}function ft(e,t,n,r){let{ownerWindow:a,includeStyleProperties:i,currentParentNodeStyle:s}=r,o=t.style,d=a.getComputedStyle(e),c=Se(e,null,r);s?.forEach((f,p)=>{c.delete(p)});let l=ve(d,c,i);l.delete("transition-property"),l.delete("all"),l.delete("d"),l.delete("content"),n&&(l.delete("position"),l.delete("margin-top"),l.delete("margin-right"),l.delete("margin-bottom"),l.delete("margin-left"),l.delete("margin-block-start"),l.delete("margin-block-end"),l.delete("margin-inline-start"),l.delete("margin-inline-end"),l.set("box-sizing",["border-box",""])),l.get("background-clip")?.[0]==="text"&&t.classList.add("______background-clip--text"),me&&(l.has("font-kerning")||l.set("font-kerning",["normal",""]),(l.get("overflow-x")?.[0]==="hidden"||l.get("overflow-y")?.[0]==="hidden")&&l.get("text-overflow")?.[0]==="ellipsis"&&e.scrollWidth===e.clientWidth&&l.set("text-overflow",["clip",""]));for(let f=o.length,p=0;p<f;p++)o.removeProperty(o.item(p));return l.forEach(([f,p],u)=>{o.setProperty(u,f,p)}),l}function mt(e,t){(Oe(e)||We(e)||je(e))&&t.setAttribute("value",e.value)}var gt=["::before","::after"],ht=["::-webkit-scrollbar","::-webkit-scrollbar-button","::-webkit-scrollbar-thumb","::-webkit-scrollbar-track","::-webkit-scrollbar-track-piece","::-webkit-scrollbar-corner","::-webkit-resizer"];function wt(e,t,n,r,a){let{ownerWindow:i,svgStyleElement:s,svgStyles:o,currentNodeStyle:d}=r;if(!s||!i)return;function c(l){let f=i.getComputedStyle(e,l),p=f.getPropertyValue("content");if(!p||p==="none")return;a?.(p),p=p.replace(/(')|(")|(counter\(.+\))/g,"");let u=[we()],g=Se(e,l,r);d?.forEach((C,E)=>{g.delete(E)});let m=ve(f,g,r.includeStyleProperties);m.delete("content"),m.delete("-webkit-locale"),m.get("background-clip")?.[0]==="text"&&t.classList.add("______background-clip--text");let b=[`content: '${p}';`];if(m.forEach(([C,E],w)=>{b.push(`${w}: ${C}${E?" !important":""};`)}),b.length===1)return;try{t.className=[t.className,...u].join(" ")}catch(C){r.log.warn("Failed to copyPseudoClass",C);return}let y=b.join(`
  `),S=o.get(y);S||(S=[],o.set(y,S)),S.push(`.${u[0]}${l}`)}gt.forEach(c),n&&ht.forEach(c)}var le=new Set(["symbol"]);async function ce(e,t,n,r,a){if(k(n)&&(He(n)||ze(n))||r.filter&&!r.filter(n))return;le.has(t.nodeName)||le.has(n.nodeName)?r.currentParentNodeStyle=void 0:r.currentParentNodeStyle=r.currentNodeStyle;let i=await ne(n,r,!1,a);r.isEnable("restoreScrollPosition")&&bt(e,i),t.appendChild(i)}async function de(e,t,n,r){let a=e.firstChild;k(e)&&e.shadowRoot&&(a=e.shadowRoot?.firstChild,n.shadowRoots.push(e.shadowRoot));for(let i=a;i;i=i.nextSibling)if(!Ue(i))if(k(i)&&Xe(i)&&typeof i.assignedNodes=="function"){let s=i.assignedNodes();for(let o=0;o<s.length;o++)await ce(e,t,s[o],n,r)}else await ce(e,t,i,n,r)}function bt(e,t){if(!_(e)||!_(t))return;let{scrollTop:n,scrollLeft:r}=e;if(!n&&!r)return;let{transform:a}=t.style,i=new DOMMatrix(a),{a:s,b:o,c:d,d:c}=i;i.a=1,i.b=0,i.c=0,i.d=1,i.translateSelf(-r,-n),i.a=s,i.b=o,i.c=d,i.d=c,t.style.transform=i.toString()}function yt(e,t){let{backgroundColor:n,width:r,height:a,style:i}=t,s=e.style;if(n&&s.setProperty("background-color",n,"important"),r&&s.setProperty("width",`${r}px`,"important"),a&&s.setProperty("height",`${a}px`,"important"),i)for(let o in i)s[o]=i[o]}var Et=/^[\w-:]+$/;async function ne(e,t,n=!1,r){let{ownerDocument:a,ownerWindow:i,fontFamilies:s,onCloneEachNode:o}=t;if(a&&Be(e))return r&&/\S/.test(e.data)&&r(e.data),a.createTextNode(e.data);if(a&&i&&k(e)&&(_(e)||H(e))){let c=await ct(e,t);if(t.isEnable("removeAbnormalAttributes")){let m=c.getAttributeNames();for(let b=m.length,y=0;y<b;y++){let S=m[y];Et.test(S)||c.removeAttribute(S)}}let l=t.currentNodeStyle=ft(e,c,n,t);n&&yt(c,t);let f=!1;if(t.isEnable("copyScrollbar")){let m=[l.get("overflow-x")?.[0],l.get("overflow-y")?.[0]];f=m.includes("scroll")||(m.includes("auto")||m.includes("overlay"))&&(e.scrollHeight>e.clientHeight||e.scrollWidth>e.clientWidth)}let p=l.get("text-transform")?.[0],u=be(l.get("font-family")?.[0]),g=u?m=>{p==="uppercase"?m=m.toUpperCase():p==="lowercase"?m=m.toLowerCase():p==="capitalize"&&(m=m[0].toUpperCase()+m.substring(1)),u.forEach(b=>{let y=s.get(b);y||s.set(b,y=new Set),m.split("").forEach(S=>y.add(S))})}:void 0;return wt(e,c,f,t,g),mt(e,c),q(e)||await de(e,c,t,g),await o?.(c),c}let d=e.cloneNode(!1);return await de(e,d,t),await o?.(d),d}function xt(e){if(e.ownerDocument=void 0,e.ownerWindow=void 0,e.svgStyleElement=void 0,e.svgDefsElement=void 0,e.svgStyles.clear(),e.defaultComputedStyles.clear(),e.sandbox){try{e.sandbox.remove()}catch(t){e.log.warn("Failed to destroyContext",t)}e.sandbox=void 0}e.workers=[],e.fontFamilies.clear(),e.fontCssTexts.clear(),e.requests.clear(),e.tasks=[],e.shadowRoots=[]}function St(e){let{url:t,timeout:n,responseType:r,...a}=e,i=new AbortController,s=n?setTimeout(()=>i.abort(),n):void 0;return fetch(t,{signal:i.signal,...a}).then(o=>{if(!o.ok)throw new Error("Failed fetch, not 2xx response",{cause:o});switch(r){case"arrayBuffer":return o.arrayBuffer();case"dataUrl":return o.blob().then(Qe);default:return o.text()}}).finally(()=>clearTimeout(s))}function W(e,t){let{url:n,requestType:r="text",responseType:a="text",imageDom:i}=t,s=n,{timeout:o,acceptOfImage:d,requests:c,fetchFn:l,fetch:{requestInit:f,bypassingCache:p,placeholderImage:u},font:g,workers:m,fontFamilies:b}=e;r==="image"&&(X||te)&&e.drawImageCount++;let y=c.get(n);if(!y){p&&p instanceof RegExp&&p.test(s)&&(s+=(/\?/.test(s)?"&":"?")+new Date().getTime());let S=r.startsWith("font")&&g&&g.minify,C=new Set;S&&r.split(";")[1].split(",").forEach(h=>{b.has(h)&&b.get(h).forEach(A=>C.add(A))});let E=S&&C.size,w={url:s,timeout:o,responseType:E?"arrayBuffer":a,headers:r==="image"?{accept:d}:void 0,...f};y={type:r,resolve:void 0,reject:void 0,response:null},y.response=(async()=>{if(l&&r==="image"){let x=await l(n);if(x)return x}return!X&&n.startsWith("http")&&m.length?new Promise((x,h)=>{m[c.size&m.length-1].postMessage({rawUrl:n,...w}),y.resolve=x,y.reject=h}):St(w)})().catch(x=>{if(c.delete(n),r==="image"&&u)return e.log.warn("Failed to fetch image base64, trying to use placeholder image",s),typeof u=="string"?u:u(i);throw x}),c.set(n,y)}return y.response}async function Ce(e,t,n,r){if(!Ae(e))return e;for(let[a,i]of vt(e,t))try{let s=await W(n,{url:i,requestType:r?"image":"text",responseType:"dataUrl"});e=e.replace(Ct(a),`$1${s}$3`)}catch(s){n.log.warn("Failed to fetch css data url",a,s)}return e}function Ae(e){return/url\((['"]?)([^'"]+?)\1\)/.test(e)}var Fe=/url\((['"]?)([^'"]+?)\1\)/g;function vt(e,t){let n=[];return e.replace(Fe,(r,a,i)=>(n.push([i,he(i,t)]),r)),n.filter(([r])=>!Q(r))}function Ct(e){let t=e.replace(/([.*+?^${}()|\[\]\/\\])/g,"\\$1");return new RegExp(`(url\\(['"]?)(${t})(['"]?\\))`,"g")}var At=["background-image","border-image-source","-webkit-border-image","-webkit-mask-image","list-style-image"];function Ft(e,t){return At.map(n=>{let r=e.getPropertyValue(n);return!r||r==="none"?null:((X||te)&&t.drawImageCount++,Ce(r,null,t,!0).then(a=>{!a||r===a||e.setProperty(n,a,e.getPropertyPriority(n))}))}).filter(Boolean)}function Nt(e,t){if(L(e)){let n=e.currentSrc||e.src;if(!Q(n))return[W(t,{url:n,imageDom:e,requestType:"image",responseType:"dataUrl"}).then(r=>{r&&(e.srcset="",e.dataset.originalSrc=n,e.src=r||"")})];(X||te)&&t.drawImageCount++}else if(H(e)&&!Q(e.href.baseVal)){let n=e.href.baseVal;return[W(t,{url:n,imageDom:e,requestType:"image",responseType:"dataUrl"}).then(r=>{r&&(e.dataset.originalSrc=n,e.href.baseVal=r||"")})]}return[]}function kt(e,t){let{ownerDocument:n,svgDefsElement:r}=t,a=e.getAttribute("href")??e.getAttribute("xlink:href");if(!a)return[];let[i,s]=a.split("#");if(s){let o=`#${s}`,d=t.shadowRoots.reduce((c,l)=>c??l.querySelector(`svg ${o}`),n?.querySelector(`svg ${o}`));if(i&&e.setAttribute("href",o),r?.querySelector(o))return[];if(d)return r?.appendChild(d.cloneNode(!0)),[];if(i)return[W(t,{url:i,responseType:"text"}).then(c=>{r?.insertAdjacentHTML("beforeend",c)})]}return[]}function Ne(e,t){let{tasks:n}=t;k(e)&&((L(e)||ge(e))&&n.push(...Nt(e,t)),Le(e)&&n.push(...kt(e,t))),_(e)&&n.push(...Ft(e.style,t)),e.childNodes.forEach(r=>{Ne(r,t)})}async function Tt(e,t){let{ownerDocument:n,svgStyleElement:r,fontFamilies:a,fontCssTexts:i,tasks:s,font:o}=t;if(!(!n||!r||!a.size))if(o&&o.cssText){let d=pe(o.cssText,t);r.appendChild(n.createTextNode(`${d}
`))}else{let d=Array.from(n.styleSheets).filter(u=>{try{return"cssRules"in u&&!!u.cssRules.length}catch(g){return t.log.warn(`Error while reading CSS rules from ${u.href}`,g),!1}}),c=n.implementation.createHTMLDocument(""),l=c.createElement("style");c.head.appendChild(l);let f=l.sheet;await Promise.all(d.flatMap(u=>Array.from(u.cssRules).map(async g=>{if(Me(g)){let m=g.href,b="";try{b=await W(t,{url:m,requestType:"text",responseType:"text"})}catch(S){t.log.warn(`Error fetch remote css import from ${m}`,S)}let y=b.replace(Fe,(S,C,E)=>S.replace(E,he(E,m)));for(let S of Rt(y))try{f.insertRule(S,f.cssRules.length)}catch(C){t.log.warn("Error inserting rule from remote css import",{rule:S,error:C})}}}))),f.cssRules.length&&d.push(f);let p=[];d.forEach(u=>{Z(u.cssRules,p)}),p.filter(u=>Ie(u)&&Ae(u.style.getPropertyValue("src"))&&be(u.style.getPropertyValue("font-family"))?.some(g=>a.has(g))).forEach(u=>{let g=u,m=i.get(g.cssText);m?r.appendChild(n.createTextNode(`${m}
`)):s.push(Ce(g.cssText,g.parentStyleSheet?g.parentStyleSheet.href:null,t).then(b=>{b=pe(b,t),i.set(g.cssText,b),r.appendChild(n.createTextNode(`${b}
`))}))})}}var Dt=/(\/\*[\s\S]*?\*\/)/g,ue=/((@.*?keyframes [\s\S]*?){([\s\S]*?}\s*?)})/gi;function Rt(e){if(e==null)return[];let t=[],n=e.replace(Dt,"");for(;;){let i=ue.exec(n);if(!i)break;t.push(i[0])}n=n.replace(ue,"");let r=/@import[\s\S]*?url\([^)]*\)[\s\S]*?;/gi,a=new RegExp("((\\s*?(?:\\/\\*[\\s\\S]*?\\*\\/)?\\s*?@media[\\s\\S]*?){([\\s\\S]*?)}\\s*?})|(([\\s\\S]*?){([\\s\\S]*?)})","gi");for(;;){let i=r.exec(n);if(i)a.lastIndex=r.lastIndex;else if(i=a.exec(n),i)r.lastIndex=a.lastIndex;else break;t.push(i[0])}return t}var Pt=/url\([^)]+\)\s*format\((["']?)([^"']+)\1\)/g,It=/src:\s*(?:url\([^)]+\)\s*format\([^)]+\)[,;]\s*)+/g;function pe(e,t){let{font:n}=t,r=n?n?.preferredFormat:void 0;return r?e.replace(It,a=>{for(;;){let[i,,s]=Pt.exec(a)||[];if(!s)return"";if(s===r)return`src: ${i};`}}):e}function Z(e,t=[]){for(let n of Array.from(e))$e(n)?t.push(...Z(n.cssRules)):"cssRules"in n?Z(n.cssRules,t):t.push(n);return t}var Mt=/\bx?link:?href\s*=\s*["'](?!data:)[^"']+["']/i;function $t(e){return Mt.test(e.innerHTML)}async function Lt(e,t){let n=await ye(e,t);if(k(n.node)&&H(n.node)&&!$t(n.node))return n.node;let{ownerDocument:r,log:a,tasks:i,svgStyleElement:s,svgDefsElement:o,svgStyles:d,font:c,progress:l,autoDestruct:f,onCloneNode:p,onEmbedNode:u,onCreateForeignObjectSvg:g}=n;a.time("clone node");let m=await ne(n.node,n,!0);if(s&&r){let E="";d.forEach((w,x)=>{E+=`${w.join(`,
`)} {
  ${x}
}
`}),s.appendChild(r.createTextNode(E))}a.timeEnd("clone node"),await p?.(m),c!==!1&&k(m)&&(a.time("embed web font"),await Tt(m,n),a.timeEnd("embed web font")),a.time("embed node"),Ne(m,n);let b=i.length,y=0,S=async()=>{for(;;){let E=i.pop();if(!E)break;try{await E}catch(w){n.log.warn("Failed to run task",w)}l?.(++y,b)}};l?.(y,b),await Promise.all([...Array.from({length:4})].map(S)),a.timeEnd("embed node"),await u?.(m);let C=Ut(m,n);return o&&C.insertBefore(o,C.children[0]),s&&C.insertBefore(s,C.children[0]),f&&xt(n),await g?.(C),C}function Ut(e,t){let{width:n,height:r}=t,a=Ge(n,r,e.ownerDocument),i=a.ownerDocument.createElementNS(a.namespaceURI,"foreignObject");return i.setAttributeNS(null,"x","0%"),i.setAttributeNS(null,"y","0%"),i.setAttributeNS(null,"width","100%"),i.setAttributeNS(null,"height","100%"),i.append(e),a.appendChild(i),a}async function ke(e,t){let n=await ye(e,t),r=await Lt(n),a=Ke(r,n.isEnable("removeControlCharacter"));n.autoDestruct||(n.svgStyleElement=Ee(n.ownerDocument),n.svgDefsElement=n.ownerDocument?.createElementNS(Y,"defs"),n.svgStyles.clear());let i=$(a,r.ownerDocument);return await ot(i,n)}var re="pagedot-widget-root",Bt=150*1024;function _t(e){let t="Unknown Browser";/Edg\/([\d.]+)/.test(e)?t=`Edge ${RegExp.$1.split(".")[0]}`:/Chrome\/([\d.]+)/.test(e)&&!/Chromium/.test(e)?t=`Chrome ${RegExp.$1.split(".")[0]}`:/Firefox\/([\d.]+)/.test(e)?t=`Firefox ${RegExp.$1.split(".")[0]}`:/Version\/([\d.]+).*Safari/.test(e)&&(t=`Safari ${RegExp.$1.split(".")[0]}`);let n="Unknown OS";return/iPhone|iPad|iPod/.test(e)?n="iOS":/Android/.test(e)?n="Android":/Mac OS X/.test(e)?n="macOS":/Windows NT/.test(e)?n="Windows":/Linux/.test(e)&&(n="Linux"),{browser:t,os:n}}function Ot(e){if(e.id)return`#${e.id}`;let t=e.getAttribute("data-testid")||e.getAttribute("data-cta")||e.getAttribute("data-section");if(t){let i=e.hasAttribute("data-testid")?"data-testid":e.hasAttribute("data-cta")?"data-cta":"data-section";return`${e.tagName.toLowerCase()}[${i}="${t}"]`}let n=[],r=e,a=0;for(;r&&r.nodeType===1&&a<4;){let i=r.tagName.toLowerCase();if(i==="html"||i==="body")break;if(r.id){n.unshift(`#${r.id}`);break}let s=i,o=Array.from(r.classList).filter(d=>d&&!d.includes(":")&&!d.includes("[")&&d.length<=24).slice(0,2);if(o.length>0)s+=`.${o.join(".")}`;else if(r.parentElement){let d=Array.from(r.parentElement.children).filter(c=>c.tagName===r?.tagName);d.length>1&&(s+=`:nth-of-type(${d.indexOf(r)+1})`)}n.unshift(s),r=r.parentElement,a+=1}return n.join(" > ")||e.tagName.toLowerCase()}function Wt(e){let t=e.indexOf(",");if(t<0)return 1/0;let n=e.slice(t+1);return Math.floor(n.length*3/4)}async function Ht(e){let t=e.style.display;e.style.display="none";try{let n=window.innerWidth,r=window.innerHeight,a=new Promise(c=>setTimeout(()=>c(null),4500)),i=ke(document.documentElement,{width:n,height:r,scale:1,style:{transform:`translate(${-window.scrollX}px, ${-window.scrollY}px)`,transformOrigin:"top left"},filter:c=>!(c instanceof HTMLElement&&c.id===re)}).catch(()=>null),s=await Promise.race([i,a]);if(!s)return null;let o=[1,.75,.55],d=[.72,.52,.36,.24];for(let c of o){let l=s;if(c<1){let f=document.createElement("canvas");f.width=Math.max(1,Math.round(s.width*c)),f.height=Math.max(1,Math.round(s.height*c));let p=f.getContext("2d");if(!p)continue;p.drawImage(s,0,0,f.width,f.height),l=f}for(let f of d){let p="";try{p=l.toDataURL("image/webp",f)}catch{return null}if(p.startsWith("data:image/webp;base64,")&&Wt(p)<Bt)return p}}return null}catch{return null}finally{e.style.display=t}}function zt(){return`
    :host {
      all: initial !important;
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      color: #FAFAFA !important;
      box-sizing: border-box !important;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      font-family: inherit;
    }
    .pd-pill-wrap {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 2147483640;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 4px;
    }
    .pd-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: #121215;
      color: #FAFAFA;
      border: 1px solid #32323B;
      padding: 10px 14px;
      font-size: 13px;
      font-weight: 500;
      line-height: 1;
      cursor: pointer;
      transition: border-color 120ms ease, background-color 120ms ease;
    }
    .pd-pill:hover {
      border-color: #FF4D00;
      background: #18181C;
    }
    .pd-pill.pd-active {
      border-color: #FF4D00;
      background: #FF4D00;
      color: #FAFAFA;
    }
    .pd-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: #FF4D00;
      flex-shrink: 0;
    }
    .pd-pill.pd-active .pd-dot {
      background: #FAFAFA;
    }
    .pd-branding {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10px;
      color: #A1A1AA;
      background: #0A0A0B;
      border: 1px solid #232329;
      padding: 3px 6px;
      text-decoration: none;
    }
    .pd-banner {
      position: fixed;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 2147483642;
      max-width: calc(100vw - 24px);
      display: flex;
      align-items: center;
      gap: 12px;
      background: #121215;
      border: 1px solid #FF4D00;
      padding: 8px 12px;
      font-size: 12px;
      color: #FAFAFA;
    }
    .pd-banner-text {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .pd-btn-ghost {
      background: transparent;
      border: 1px solid #32323B;
      color: #A1A1AA;
      padding: 4px 8px;
      font-size: 11px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      cursor: pointer;
      flex-shrink: 0;
    }
    .pd-btn-ghost:hover {
      border-color: #FAFAFA;
      color: #FAFAFA;
    }
    .pd-highlight {
      position: fixed;
      pointer-events: none;
      z-index: 2147483639;
      border: 2px solid #FF4D00;
      background: rgba(255, 77, 0, 0.08);
      display: none;
    }
    .pd-backdrop {
      position: fixed;
      inset: 0;
      z-index: 2147483643;
      background: rgba(10, 10, 11, 0.45);
    }
    .pd-popover {
      position: fixed;
      z-index: 2147483644;
      width: min(360px, calc(100vw - 24px));
      background: #121215;
      border: 1px solid #32323B;
      color: #FAFAFA;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .pd-popover-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      border-bottom: 1px solid #232329;
      padding-bottom: 10px;
    }
    .pd-popover-title {
      font-size: 13px;
      font-weight: 600;
      color: #FAFAFA;
    }
    .pd-meta {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      color: #A1A1AA;
      background: #0A0A0B;
      border: 1px solid #232329;
      padding: 6px 8px;
      word-break: break-all;
    }
    .pd-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .pd-label {
      font-size: 11px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #A1A1AA;
    }
    .pd-textarea, .pd-input {
      width: 100%;
      background: #0A0A0B;
      border: 1px solid #232329;
      color: #FAFAFA;
      padding: 8px 10px;
      font-size: 13px;
      outline: none;
      resize: vertical;
    }
    .pd-textarea:focus, .pd-input:focus {
      border-color: #FF4D00;
    }
    .pd-error {
      font-size: 12px;
      color: #FF4D00;
    }
    .pd-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
    }
    .pd-btn-primary {
      background: #FF4D00;
      color: #FAFAFA;
      border: 1px solid #FF4D00;
      padding: 8px 14px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    .pd-btn-primary:hover {
      background: #E04300;
    }
    .pd-btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .pd-toast {
      position: fixed;
      right: 16px;
      bottom: 72px;
      z-index: 2147483645;
      background: #121215;
      border: 1px solid #22C55E;
      color: #FAFAFA;
      padding: 10px 14px;
      font-size: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      max-width: calc(100vw - 32px);
    }
  `}function jt(){return document.currentScript instanceof HTMLScriptElement?document.currentScript:document.querySelector("script[data-project]")}async function Te(){if(document.getElementById(re))return;let e=jt(),t=e?.getAttribute("data-project")?.trim();if(!t)return;let n=window.location.origin;if(e?.src)try{n=new URL(e.src,window.location.href).origin}catch{n=window.location.origin}let r;try{let w=await fetch(`${n}/api/widget/config?project=${encodeURIComponent(t)}`,{mode:"cors"});if(!w.ok||(r=await w.json(),!r.valid))return}catch{return}let a=document.createElement("div");a.id=re,document.body.appendChild(a);let i=a.attachShadow({mode:"open"}),s=document.createElement("style");s.textContent=zt(),i.appendChild(s);let o=document.createElement("div");i.appendChild(o);let d=document.createElement("div");d.className="pd-highlight",i.appendChild(d);let c="idle",l=null,f=null,p=null,u=null,g=!1;function m(w){f=w,p!==null&&window.clearTimeout(p),E(),p=window.setTimeout(()=>{f=null,E()},3200)}function b(w){return(w.composedPath?w.composedPath():[]).includes(a)||w.target===a}function y(w){if(c!=="selecting")return;if(b(w)){d.style.display="none";return}let x=document.elementFromPoint(w.clientX,w.clientY);if(!x||x===a||x===document.documentElement){d.style.display="none";return}let h=x.getBoundingClientRect();d.style.display="block",d.style.top=`${h.top}px`,d.style.left=`${h.left}px`,d.style.width=`${h.width}px`,d.style.height=`${h.height}px`}async function S(w){if(c!=="selecting"||b(w))return;w.preventDefault(),w.stopPropagation(),w.stopImmediatePropagation(),d.style.display="none";let x=document.elementFromPoint(w.clientX,w.clientY)||w.target||document.body,h=window.innerWidth,A=window.innerHeight,v=Number((w.clientX/Math.max(1,h)*100).toFixed(2)),oe=Number((w.clientY/Math.max(1,A)*100).toFixed(2)),{browser:P,os:R}=_t(navigator.userAgent),U=Ot(x);c="composing",u=null;let I=await Ht(a);l={clickXPct:v,clickYPct:oe,clientX:w.clientX,clientY:w.clientY,pageUrl:window.location.href,viewportW:h,viewportH:A,browser:P,os:R,cssSelector:U,screenshotDataUrl:I},E()}function C(w){w.key==="Escape"&&c!=="idle"&&(c="idle",l=null,u=null,d.style.display="none",E())}document.addEventListener("mousemove",y,!0),document.addEventListener("click",S,!0),document.addEventListener("keydown",C,!0);function E(){o.innerHTML="";let w=document.createElement("div");w.className="pd-pill-wrap";let x=document.createElement("button");if(x.type="button",x.className=`pd-pill ${c==="selecting"?"pd-active":""}`,x.setAttribute("data-pagedot-trigger","true"),x.innerHTML=`<span class="pd-dot"></span><span>${c==="selecting"?"Select element...":"Leave feedback"}</span>`,x.addEventListener("click",()=>{c==="idle"?(c="selecting",u=null):(c="idle",l=null,d.style.display="none"),E()}),w.appendChild(x),r.showBranding){let h=document.createElement("a");h.className="pd-branding",h.href=n,h.target="_blank",h.rel="noopener noreferrer",h.textContent="Powered by Pagedot",w.appendChild(h)}if(o.appendChild(w),c==="selecting"){let h=document.createElement("div");h.className="pd-banner";let A=document.createElement("span");A.className="pd-banner-text",A.textContent="Click any element to drop a pin";let v=document.createElement("button");v.type="button",v.className="pd-btn-ghost",v.textContent="Cancel",v.addEventListener("click",()=>{c="idle",d.style.display="none",E()}),h.appendChild(A),h.appendChild(v),o.appendChild(h)}if(c==="composing"&&l){let h=l,A=document.createElement("div");A.className="pd-backdrop",A.addEventListener("click",()=>{g||(c="idle",l=null,u=null,E())}),o.appendChild(A);let v=document.createElement("form");if(v.className="pd-popover",window.innerWidth<=640)v.style.left="12px",v.style.right="12px",v.style.bottom="16px";else{let ae=Math.min(Math.max(12,h.clientX+12),Math.max(12,window.innerWidth-360-12)),De=Math.min(Math.max(12,h.clientY+12),Math.max(12,window.innerHeight-310-12));v.style.left=`${ae}px`,v.style.top=`${De}px`}let P=document.createElement("div");P.className="pd-popover-head",P.innerHTML='<span class="pd-popover-title">Drop feedback pin</span>';let R=document.createElement("button");R.type="button",R.className="pd-btn-ghost",R.textContent="Close",R.addEventListener("click",()=>{g||(c="idle",l=null,u=null,E())}),P.appendChild(R),v.appendChild(P);let U=document.createElement("div");U.className="pd-meta",U.textContent=`${h.viewportW}x${h.viewportH} \xB7 ${h.cssSelector}`,v.appendChild(U);let I=document.createElement("div");I.className="pd-field";let G=document.createElement("label");G.className="pd-label",G.textContent="What needs fixing?";let T=document.createElement("textarea");T.className="pd-textarea",T.rows=3,T.placeholder="Describe the visual bug or copy change...",T.setAttribute("data-pagedot-comment","true"),I.appendChild(G),I.appendChild(T),v.appendChild(I);let z=document.createElement("div");z.className="pd-field";let K=document.createElement("label");K.className="pd-label",K.textContent="Your name (optional)";let M=document.createElement("input");M.type="text",M.className="pd-input",M.placeholder="e.g. Sarah",M.setAttribute("data-pagedot-author","true"),z.appendChild(K),z.appendChild(M),v.appendChild(z);let F=document.createElement("div");F.className="pd-error",F.setAttribute("role","alert"),F.textContent=u||"",F.style.display=u?"block":"none",v.appendChild(F);let j=document.createElement("div");j.className="pd-actions";let B=document.createElement("button");B.type="button",B.className="pd-btn-ghost",B.textContent="Cancel",B.addEventListener("click",()=>{g||(c="idle",l=null,u=null,E())});let N=document.createElement("button");N.type="submit",N.className="pd-btn-primary",N.disabled=g,N.textContent=g?"Saving...":"Submit pin",N.setAttribute("data-pagedot-submit","true"),j.appendChild(B),j.appendChild(N),v.appendChild(j),v.addEventListener("submit",async ie=>{if(ie.preventDefault(),g)return;let J=T.value.trim();if(!J){u="Enter a note before dropping this pin.",F.textContent=u,F.style.display="block",T.focus();return}g=!0,N.disabled=!0,N.textContent="Saving...",u=null,F.style.display="none";try{if(!(await fetch(`${n}/api/pins`,{method:"POST",mode:"cors",headers:{"Content-Type":"application/json"},body:JSON.stringify({projectKey:t,comment:J,authorName:M.value.trim()||null,pageUrl:h.pageUrl,viewportW:h.viewportW,viewportH:h.viewportH,browser:h.browser,os:h.os,cssSelector:h.cssSelector,clickXPct:h.clickXPct,clickYPct:h.clickYPct,screenshotDataUrl:h.screenshotDataUrl})})).ok)throw new Error("Could not save pin.");g=!1,c="idle",l=null,m("Pin dropped \u2014 sent to the developer.")}catch{g=!1,N.disabled=!1,N.textContent="Submit pin",u="Could not save pin. Try again.",F.textContent=u,F.style.display="block"}}),o.appendChild(v),window.setTimeout(()=>T.focus(),10)}if(f){let h=document.createElement("div");h.className="pd-toast",h.setAttribute("role","status"),h.textContent=f,o.appendChild(h)}}E()}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",()=>{Te()}):Te();})();
