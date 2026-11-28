// LAB145: exact visible sensor crop and projective rectification, local only.
export function visibleSensorRectV145(w,h,vw,vh){
 if(![w,h,vw,vh].every(x=>Number.isFinite(x)&&x>0))throw Error('Inquadratura non disponibile');
 const scale=Math.max(vw/w,vh/h),sw=vw/scale,sh=vh/scale;
 return {x:(w-sw)/2,y:(h-sh)/2,w:sw,h:sh};
}
export const fullQuadV145=()=>[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}];
export function validQuadV145(q){
 return Array.isArray(q)&&q.length===4&&q.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)&&q.every((p,i)=>{
 const b=q[(i+1)%4],c=q[(i+2)%4];return (b.x-p.x)*(c.y-b.y)-(b.y-p.y)*(c.x-b.x)>0.0001;
 });
}
export function projectQuadV145(q,u,v){
 const [a,b,c,d]=q;
 const dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x;
 const dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y;
 const det=dx1*dy2-dx2*dy1;
 const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;
 const den=1+g*u+h*v;
 return {x:(a.x+(b.x-a.x+g*b.x)*u+(d.x-a.x+h*d.x)*v)/den,
 y:(a.y+(b.y-a.y+g*b.y)*u+(d.y-a.y+h*d.y)*v)/den};
}
export function rectifiedSizeV145(q,w,h){
 const dist=(a,b)=>Math.hypot((a.x-b.x)*w,(a.y-b.y)*h);
 const width=Math.max(dist(q[0],q[1]),dist(q[3],q[2])),height=Math.max(dist(q[0],q[3]),dist(q[1],q[2]));
 const scale=Math.min(1,2400/Math.max(width,height));
 return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
export function canvasBlobV145(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Immagine non disponibile')),'image/jpeg',0.94));}
export async function rectifyScanV145(img,q){
 if(!validQuadV145(q))throw Error('Selezione non valida');
 const w=img.naturalWidth,h=img.naturalHeight,src=document.createElement('canvas');
 src.width=w;src.height=h;
 const ctx=src.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
 const pixels=ctx.getImageData(0,0,w,h).data;
 const out=document.createElement('canvas'),size=rectifiedSizeV145(q,w,h);
 out.width=size.width;out.height=size.height;
 const target=out.getContext('2d'),data=target.createImageData(out.width,out.height);
 for(let y=0;y<out.height;y++){
  for(let x=0;x<out.width;x++){
   const p=projectQuadV145(q,(x+.5)/out.width,(y+.5)/out.height);
   const sx=Math.max(0,Math.min(w-1,p.x*w-.5)),sy=Math.max(0,Math.min(h-1,p.y*h-.5));
   const x0=Math.floor(sx),y0=Math.floor(sy),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),fx=sx-x0,fy=sy-y0;
   const i=(y*out.width+x)*4;
   for(let k=0;k<3;k++)data.data[i+k]=(pixels[(y0*w+x0)*4+k]*(1-fx)+pixels[(y0*w+x1)*4+k]*fx)*(1-fy)+(pixels[(y1*w+x0)*4+k]*(1-fx)+pixels[(y1*w+x1)*4+k]*fx)*fy;
   data.data[i+3]=255;
  }
  if(y%80===0)await new Promise(r=>setTimeout(r,0));
 }
 target.putImageData(data,0,0);const blob=await canvasBlobV145(out);
 src.width=out.width=1;src.height=out.height=1;return blob;
}
