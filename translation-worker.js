// Exécuté uniquement si la traduction intégrée du navigateur est indisponible.
// Le CDN fournit le moteur, Hugging Face fournit les poids. Le texte reste ici.
const dist='https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/';
async function load(){
 const {env,pipeline}=await import(dist+'transformers.min.js');
 env.allowLocalModels=false;
 env.backends.onnx.wasm.wasmPaths=dist;
 env.backends.onnx.wasm.numThreads=1;
 return pipeline('translation','Xenova/opus-mt-en-fr',{quantized:true});
}
let model;
self.onmessage=async({data})=>{
 try{
  model??=load();
  const translate=await model;
  const [result]=await translate(data,{max_new_tokens:240,num_beams:1});
  if(!result.translation_text?.trim())throw Error();
  self.postMessage({text:result.translation_text.trim()});
 }catch{self.postMessage({error:true});}
};
