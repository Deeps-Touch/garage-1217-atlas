import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({"meshopt.decoder":MeshoptDecoder,"meshopt.encoder":MeshoptEncoder}); await MeshoptDecoder.ready;
const id=process.argv[2]; const doc=await io.read(`../../app/public/models/extras/${id}.glb`);
const rows=[];
for (const n of doc.getRoot().listNodes()) { const mesh=n.getMesh(); if(!mesh) continue; let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9]; for(const p of mesh.listPrimitives()){ const a=p.getAttribute("POSITION"); if(!a) continue; const mi=a.getMinNormalized? a.getMinNormalized([]):a.getMin([]); const ma=a.getMaxNormalized? a.getMaxNormalized([]):a.getMax([]); for(let i=0;i<3;i++){mn[i]=Math.min(mn[i],mi[i]);mx[i]=Math.max(mx[i],ma[i]);} } const m=n.getWorldMatrix(); let size=[mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]]; rows.push({name:n.getName(), parent:n.getParentNode()?.getName(), localSize:size.map(v=>+v.toFixed(2)), S:n.getScale().map(v=>+v.toFixed(3)), T:n.getTranslation().map(v=>+v.toFixed(2)), hasMesh:true}); }
rows.sort((a,b)=>Math.max(...b.localSize)-Math.max(...a.localSize)); console.log(rows.slice(0,15).map(r=>JSON.stringify(r)).join("\n"));
