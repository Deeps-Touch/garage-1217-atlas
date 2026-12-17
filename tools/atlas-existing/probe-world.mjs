import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({"meshopt.decoder":MeshoptDecoder,"meshopt.encoder":MeshoptEncoder}); await MeshoptDecoder.ready;
const doc=await io.read("../../app/public/models/extras/bmw-m4-widebody.glb"); const root=doc.getRoot();
const rows=[];
for (const n of root.listNodes()) { const mesh=n.getMesh(); if(!mesh) continue; let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9]; for(const p of mesh.listPrimitives()){ const a=p.getAttribute("POSITION"); if(!a) continue; const mi=a.getMinNormalized? a.getMinNormalized([]):a.getMin([]); const ma=a.getMaxNormalized? a.getMaxNormalized([]):a.getMax([]); for(let i=0;i<3;i++){mn[i]=Math.min(mn[i],mi[i]);mx[i]=Math.max(mx[i],ma[i]);} } 
  // compute world corners via matrix
  const M=n.getWorldMatrix(); let wmn=[1e9,1e9,1e9],wmx=[-1e9,-1e9,-1e9];
  for(let i=0;i<8;i++){ const x=i&1?mx[0]:mn[0], y=i&2?mx[1]:mn[1], z=i&4?mx[2]:mn[2]; const w=[M[0]*x+M[4]*y+M[8]*z+M[12],M[1]*x+M[5]*y+M[9]*z+M[13],M[2]*x+M[6]*y+M[10]*z+M[14]]; for(let k=0;k<3;k++){wmn[k]=Math.min(wmn[k],w[k]);wmx[k]=Math.max(wmx[k],w[k]);} }
  rows.push({name:n.getName(),parent:n.getParentNode()?.getName()?.slice(0,60),extent:wmx.map((v,i)=>+(v-wmn[i]).toFixed(2)),center:wmn.map((v,i)=>+((v+wmx[i])/2).toFixed(2)),mats:mesh.listPrimitives().map(p=>p.getMaterial()?.getName())});
}
rows.sort((a,b)=>Math.max(...b.extent)-Math.max(...a.extent)); console.log(rows.slice(0,14).map(r=>JSON.stringify(r)).join("\n"));
