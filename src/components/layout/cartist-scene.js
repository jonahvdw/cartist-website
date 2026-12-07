/**
 * CARTIST-LAADSCHERM (vector) — scène uit Cartist-Huisstijl/Logo/Logo animatie/Cartist-Website-Vector
 * (cartist/cartist-loader.js, ongewijzigd overgenomen: SVG-paden, beweging en compositie).
 * Het afspelen zelf gebeurt in Intro.tsx. Aanpassen? Pas src/scene.js in dat pakket aan, bouw opnieuw met
 * `python3 src/build.py` en kopieer het scènegedeelte (const cartistScene = …) hierheen.
 *
 * cartistScene.camera(breedte, hoogte) → camera; cartistScene.state(camera, t) → waarden voor de SVG-sjabloon
 * cartistScene.art (met {naam}-plaatshouders); t in seconden (0 → 3, het logo staat stil vanaf 2,26 s).
 */
const cartistScene = (() => {
const B='M11.322 1.41c-.33.014-.66.042-.992.078l-.107 2.944a9.95 9.95 0 0 1 .71-.094l.07-1.988-.013-.137.043.13.664 1.489h.606l.664-1.488.04-.131-.01.137.07 1.988c.232.022.473.054.71.094l-.109-2.944a14.746 14.746 0 0 0-.992-.078l-.653 1.625-.023.12-.023-.12-.655-1.625zm6.696 1.824l-1.543 2.428c.195.15.452.371.617.522l1.453-.754.092-.069-.069.094-.752 1.453c.163.175.398.458.53.63l2.43-1.544a16.135 16.135 0 0 0-.46-.568L18.777 6.44l-.105.092.078-.115.68-1.356-.48-.48-1.356.68-.115.078.091-.106 1.018-1.539c-.18-.152-.351-.291-.57-.46zM5.5 3.785c-.36.037-.638.283-1.393 1.125a18.97 18.97 0 0 0-.757.914l2.074 1.967c.687-.76.966-1.042 1.508-1.613.383-.405.6-.87.216-1.317-.208-.242-.558-.295-.85-.175l-.028.01.01-.026a.7.7 0 0 0-.243-.734.724.724 0 0 0-.537-.15zm.006.615c.136-.037.277.06.308.2.032.14-.056.272-.154.382-.22.25-1.031 1.098-1.031 1.098l-.402-.383c.417-.51.861-.974 1.062-1.158a.55.55 0 0 1 .217-.139zM6.463 5.125c.047 0 .096.013.14.043.088.059.128.16.106.26-.026.119-.125.231-.205.318l-1.045 1.12-.42-.4s.787-.832 1.045-1.099c.102-.106.168-.17.238-.205a.331.331 0 0 1 .14-.037z',W=' M749.3 248.6H697.9C697.9 223 680.8 207.9 654.4 207.9C618.9 207.9 604.1 227.1 604.1 266.9V272.8C604.1 313.7 619.6 331.4 654.5 331.4C681.9 331.4 699.5 317.4 699.5 291.7H749.3C749.3 341.9 715 372.5 654.9 372.5C583.7 372.5 550 338 550 269.8C550 203 585.4 167.2 654.1 167.2C710 167.2 749.3 193.9 749.3 248.6Z M835.8 170.8H897.9L976.5 369H920L907.4 335H824L811.8 369H757.7Z M865 216H866.9L877.2 249.3 894.1 295.5H837.7L854.2 249.3Z M993.7 170.8H1116.1C1156.8 170.8 1182.7 194.2 1182.7 232.9C1182.7 256.5 1171.4 278.8 1148.9 291.1L1188.7 369H1129.9L1096.4 299.8H1046.7V369H993.7Z M1046.7 210.6V260.5H1104.3C1119.4 260.5 1129 250.9 1129 234.4C1129 220 1120.9 210.6 1105.8 210.6Z M1196.2 170.8H1384.7V213.7H1316.9V369H1264V213.7H1196.2Z M1407 170.8H1460V369H1407Z M1666.1 230H1616C1616 214.7 1602.5 205.6 1580.5 205.6C1558.8 205.6 1545.9 211.3 1545.9 222.3C1545.9 235.5 1568.8 239.4 1596 246.5C1630.7 254.3 1671.9 264.6 1671.9 306.7C1671.9 352.6 1634.3 372.5 1583.1 372.5C1527 372.5 1487.8 356.9 1487.8 309.1V303.5H1539V309.5C1539 325.7 1555.9 332.9 1579.7 332.9C1604.3 332.9 1617.9 326.8 1617.9 314.4C1617.9 300.9 1595.9 295.3 1564 288.4C1526.6 280.7 1491.8 267.6 1491.8 227.1C1491.8 184.5 1535.4 167.2 1579.8 167.2C1620.4 167.2 1666.1 183.1 1666.1 227.7Z M1683.4 170.8H1871.9V213.7H1804.1V369H1751.2V213.7H1683.4Z';
const PI=Math.PI,cos=Math.cos,sin=Math.sin;
const sat=p=>Math.max(0,Math.min(1,p));
const sm=(a,b,t)=>{const p=sat((t-a)/(b-a));return p*p*(3-2*p)};
const e=(a,b,t)=>{const p=sat((t-a)/(b-a));return p*p*p*(10+p*(-15+6*p))};
const mix=(a,b,p)=>a+(b-a)*p;
const color=(a,b,p)=>'rgb('+a.map((v,k)=>Math.round(mix(v,b[k],p))).join(',')+')';
const n=x=>Number(x.toFixed(4));
const route=[[0,-53,238,2400,-630],[.27,962,272,4240,690],[.412,1450,372,1600,0],[.49,1526,290,0,-1790],[.63,1250,125,-3280,0],[.74,1007,189,-835,1060],[.876,985,270,0,0]];
function camera(w,h){
 const portrait=1-sm(.93,1.48,w/h);
 const s=Math.min(w*mix(.55,.824,portrait)/1781,h/1130);
 const V=w/s,U=h/s,left=985-V/2,top=270-U/2;
 return {w,h,V,U,left,top,arc:Math.min(mix(2.48,4.18,portrait),U/465),boost:mix(76,213,portrait)};
}
function fly(c,t){
 if(t>=.876)return [mix(985,270,e(1.58,2.25,t)),270];
 let i=0;while(route[i+1][0]<t)i++;
 let a=route[i],b=route[i+1],dt=b[0]-a[0],p=sat((t-a[0])/dt);
 const calc=j=>mix(a[j],b[j],p*p*(3-2*p))+p*(1-p)*dt*((1-p)*a[j+2]-p*b[j+2]);
 return [calc(1)+(c.left-7)*(1-e(0,.3,t)),270+(calc(2)-270)*c.arc];
}
const rad=(c,t)=>c.boost*e(.6,.94,t)*(1-e(1.44,2.13,t))+29+52*sm(.05,.62,t)+130*e(.56,.95,t)-32*e(1.72,2.25,t);
function ribbon(c,t,shift,length,thick){
 if(t<=0||t>1.19)return 'M0 0';
 const start=Math.max(.0001,t-length),end=Math.min(.83,t);
 if(start>=end)return 'M0 0';
 const a=[],b=[],num=Math.ceil((end-start)*255);
 for(let j=0;j<=num;j++){
  const f=mix(start,end,j/num),P=fly(c,f),D=fly(c,f-.0001),dx=P[0]-D[0],dy=P[1]-D[1],den=Math.hypot(dx,dy)||1;
  const off=rad(c,f)*shift,z=thick*sm(0,.6,1-(t-f)/length);
  const pt=m=>n(P[0]-dy/den*m)+' '+n(P[1]+dx/den*m);
  a.push(pt(off+z));b.push(pt(off-z));
 }
 return 'M'+a.join('L')+'L'+b.reverse().join('L')+'Z';
}
function state(c,t){
 const P=fly(c,t),r=rad(c,t),s=r/100;
 const yaw=1.04-.67*sm(.05,.35,t)-1.40*sm(.36,.59,t)+1.09*e(.6,.95,t)-.06*sm(.94,1.27,t);
 const pitch=.44-1.03*sm(.14,.48,t)+.68*sm(.52,.90,t)-.09*sm(.90,1.18,t);
 const angle=(.25*(1-e(.55,.9,t))-.45*sm(.28,.49,t)*(1-sm(.49,.86,t)))*180/PI-1035*e(0,1,Math.pow(sat((t-1.02)/1.23),1.28));
 const change=e(1.43,1.91,t),hole=e(1.51,1.98,t)*100*88/179;
 const speed=sm(1.2,1.63,t)*(1-e(1.87,2.2,t));
 const dx=18*Math.tan(yaw)/cos(pitch),dy=-18*Math.tan(pitch);
 const v=Math.hypot(dx,dy)||1,x=-100*dy/v,y=100*dx/v;
 const depth='M'+x+' '+y+'l'+dx+' '+dy+'a100 100 0 0 0 '+(-2*x)+' '+(-2*y)+'l'+(-dx)+' '+(-dy)+'Z';
 const ring='M100 0a100 100 0 1 0 -200 0a100 100 0 1 0 200 0Z'+(hole>.001?'M'+hole+' 0a'+hole+' '+hole+' 0 1 1 '+(-2*hole)+' 0a'+hole+' '+hole+' 0 1 1 '+(2*hole)+' 0Z':'');
 const inner=mix(58.5,100.8,change), glossy=1-e(1.64,2.13,t);
 const hues=[[50,79,156],[29,29,29],[231,62,35],[17,155,218]];
 const shade=i=>color(i%2?[243,248,255]:[0,128,220],hues[i],change);
 return {
  box:[c.left,c.top,c.V,c.U].join(' '),bg:'translate('+c.left+' '+c.top+') scale('+c.V+' '+c.U+')',
  trail0:ribbon(c,t,.20,.65,3.2),trail1:ribbon(c,t,-.24,.56,2.45),trail2:ribbon(c,t,.51,.48,1.3),
  trails:1-e(.8,1.2,t),body:'matrix('+[s*cos(yaw),0,s*sin(yaw)*sin(pitch),s*cos(pitch),P[0],P[1]].map(n).join(' ')+')',
  depth,side:t<1.27?1:0,rot:'rotate('+angle+')',speed,
  ring,inner,quad:'scale('+inner/100+')',blue:shade(0),black:shade(1),red:shade(2),cyan:shade(3),
  cross:1-change,glossy,rim:1-e(1.91,2.07,t),caption:1-e(1.44,1.78,t),shine:'rotate('+(yaw*55-15)+')',
  text:t<1.67?0:1,cut:P[0]+r+34,offset:'translate('+(-800*(1-e(1.60,2.26,t)))+' 0)'
 };
}
const stops=(cols)=>cols.map(([x,c,o=1])=>'<stop offset="'+x+'%" stop-color="'+c+'" stop-opacity="'+o+'"/>').join('');
const gradient=(id,cols)=>'<linearGradient id="cp-'+id+'" gradientUnits="userSpaceOnUse" x1="-83" y1="-67" x2="76" y2="77" gradientTransform="{shine}">'+stops(cols)+'</linearGradient>';
const art=`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="{box}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
<defs>
 <radialGradient id="cp-night" cx=".37" cy=".47" r=".71"><stop stop-color="#28303c"/><stop offset=".55" stop-color="#141922"/><stop offset="1" stop-color="#080b10"/></radialGradient>
 <radialGradient id="cp-halo" cx=".5" cy=".5" r=".5"><stop stop-color="#617081" stop-opacity=".58"/><stop offset="1" stop-color="#334158" stop-opacity="0"/></radialGradient>
${gradient('metal',[[0,'#f8fdff'],[12,'#7794b7'],[26,'#eaf4ff'],[32,'#ffffff'],[42,'#9fb2c6'],[48,'#627789'],[57,'#202e3e'],[73,'#c1d1de'],[88,'#ffffff'],[100,'#4c6177']])}
${gradient('band',[[0,'#0a1019'],[25,'#263243'],[49,'#04080c'],[70,'#161d29'],[100,'#02060b']])}
${gradient('glaze',[[0,'#fafcff',.02],[29,'#ffffff',.21],[45,'#ffffff',0],[66,'#051327',.13],[86,'#08162a',.41],[100,'#fff',.08]])}
 <clipPath id="cp-shape"><path d="{ring}" clip-rule="evenodd"/></clipPath>
 <clipPath id="cp-inner"><circle r="{inner}"/></clipPath>
 <clipPath id="cp-text"><rect x="{cut}" width="1950" y="120" height="300"/></clipPath>
</defs>
<g id="cp-bg"><rect transform="{bg}" x="-.005" y="-.005" width="1.01" height="1.01" fill="url(#cp-night)"/>
<ellipse cx="281" cy="262" rx="740" ry="620" fill="url(#cp-halo)"/></g>
<g opacity="{trails}"><path d="{trail2}" fill="#368bfb"/><path d="{trail1}" fill="#e3f3ff"/><path d="{trail0}" fill="#7abaff"/></g>
<g transform="{body}">
 <g opacity="{speed}" transform="{rot}" fill="none" stroke-linecap="round">
  <circle r="104.4" stroke="#91bdff" stroke-opacity=".87" stroke-width=".96" stroke-dasharray="170 158"/>
  <circle r="108.1" stroke="#d8f6ff" stroke-opacity=".59" stroke-width=".52" stroke-dasharray="100 239" transform="rotate(77)"/>
 </g>
 <path d="{depth}" opacity="{side}" fill="url(#cp-metal)"/>
 <g clip-path="url(#cp-shape)">
  <g opacity="{rim}"><circle r="101" fill="url(#cp-metal)"/>
  <circle r="98.55" fill="none" stroke="#ffffff" stroke-opacity=".71" stroke-width=".47"/>
  <circle r="96" fill="url(#cp-band)" stroke="#020908" stroke-width=".47"/></g>
  <g transform="{rot}" opacity="{caption}"><path transform="translate(-100 -100) scale(8.333333333)" fill="white" fill-rule="evenodd" d="${B}"/></g>
  <g clip-path="url(#cp-inner)">
   <g transform="{rot}">
    <rect x="-130" y="-130" width="260" height="260" fill="{blue}"/>
    <rect x="0" y="-130" width="130" height="130" fill="{black}"/>
    <rect x="-130" y="0" width="260" height="130" fill="{cyan}"/>
    <rect x="0" y="0" width="130" height="130" fill="{red}"/>
    <path d="M-100 0H100M0-100V100" stroke="url(#cp-metal)" opacity="{cross}" stroke-width=".7"/>
   </g>
  </g>
  <circle r="{inner}" fill="none" stroke="url(#cp-metal)" stroke-width="2.2" opacity="{glossy}"/>
  <circle r="101" fill="url(#cp-glaze)" opacity="{glossy}"/>
 </g>
</g>
<g clip-path="url(#cp-text)" opacity="{text}"><path transform="{offset}" fill="#fff" fill-rule="evenodd" d="${W}"/></g>
</svg>`;
function frame(w,h,t){
 const k=state(camera(w,h),t);
 return art.replace(/\{(\w+)\}/g,(_,i)=>k[i]).replace('width="100%" height="100%"','width="'+w+'" height="'+h+'"');
}
return {camera,state,art,frame};
})();

export default cartistScene;
