const styles={
 "매거진형":"Korean magazine editorial photography, natural contrast, soft flash, subtle film grain",
 "감성형":"dreamy warm analog photography, gentle window light, muted pastels",
 "정보형":"clean editorial studio photography, tactile materials, soft shadows, simple composition",
 "밈형":"playful candid reaction photograph, exaggerated comedic timing, vibrant colors"
};
export async function onRequestPost({request,env}){
 if(request.headers.get('Origin') && request.headers.get('Origin')!==new URL(request.url).origin)return new Response(null,{status:403});
 if(!request.headers.get('content-type')?.includes('application/json'))return new Response(null,{status:415});
 try{
 const {scene,style,color}=await request.json();
 if(typeof scene!=="string"||!scene.trim()||scene.length>700)return new Response(null,{status:400});
 const prompt=[styles[style]||styles["매거진형"],scene,"Single immersive real-world scene, central focal point, medium shot with generous space around subject, contemporary South Korea. Fully clothed adults if present. No captions, no writing, no logo, no icons or collage. Blank surfaces.",/^#[0-9a-f]{6}$/i.test(color)?"Accent color "+color:""].join(". ");
 const r=await env.AI.run("@cf/black-forest-labs/flux-1-schnell",{prompt,steps:4});
 if(!r?.image)throw Error();
 return new Response(Uint8Array.from(atob(r.image),ch=>ch.charCodeAt(0)),{headers:{"Content-Type":"image/jpeg","Cache-Control":"private, no-store"}});
 }catch{return new Response(null,{status:503})}
}