/* Browser-side defense in depth for administrator-only image uploads. */
const supported=new Set(['image/jpeg','image/png','image/webp','image/gif']);
const limit=5*1024*1024;
const maxPixels=40_000_000;
const match=(bytes,offset,signature)=>signature.every((v,i)=>bytes[offset+i]===v);
const ascii=value=>[...value].map(c=>c.charCodeAt(0));
export function rasterMime(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<12)return '';
 if(match(bytes,0,[255,216,255]))return 'image/jpeg';
 if(match(bytes,0,[137,80,78,71,13,10,26,10]))return 'image/png';
 if(match(bytes,0,ascii('GIF87a'))||match(bytes,0,ascii('GIF89a')))return 'image/gif';
 if(match(bytes,0,ascii('RIFF'))&&match(bytes,8,ascii('WEBP')))return 'image/webp';
 return '';
}
export function decodeDimensions(file){
 return new Promise((resolve,reject)=>{
  const src=URL.createObjectURL(file);
  const image=new Image();
  let done=false;
  const finish=(error,dimensions)=>{
   if(done)return;done=true;
   clearTimeout(timer);image.onload=null;image.onerror=null;URL.revokeObjectURL(src);
   if(error)reject(error);else resolve(dimensions);
  };
  const timer=setTimeout(()=>finish(new Error('type')),10000);
  image.onerror=()=>finish(new Error('type'));
  image.onload=()=>finish(null,{width:image.naturalWidth,height:image.naturalHeight});
  image.src=src;
 });
}
export async function validateRasterUpload(file,decode=decodeDimensions){
 if(!file||!supported.has(file.type)||!file.size)throw new Error('type');
 if(file.size>limit)throw new Error('size');
 const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());
 if(rasterMime(bytes)!==file.type)throw new Error('type');
 let d;try{d=await decode(file);}catch{throw new Error('type');}
 if(!Number.isSafeInteger(d?.width)||!Number.isSafeInteger(d?.height)||d.width<1||d.height<1)throw new Error('type');
 if(d.width>maxPixels/d.height)throw new Error('dimensions');
 return true;
}
