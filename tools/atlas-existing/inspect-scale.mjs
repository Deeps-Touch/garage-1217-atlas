import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({"meshopt.decoder":MeshoptDecoder}); await MeshoptDecoder.ready;
for (const id of ["porsche-992-gt3r","lamborghini-aventador","mercedes-s580","bmw-m4-widebody","xiaomi-yu7","xiaomi-su7-ultra"]) {
 const doc=await io.read(`../../reports/audit/tmpflat-${id}.glb`).catch(async()=>await io.read(`../../app/public/models/cars/${id}.glb`));
 console.log("\n==",id,"nodes",doc.getRoot().listNodes().length);
 for (const n of doc.getRoot().listNodes()) {
   const s=n.getScale(); if(Math.max(...s.map(x=>Math.abs(x-1)))>0.001 || n.getMesh() && n.listChildren().length>0) console.log(n.getName(),"S",s.map(v=>+v.toFixed(5)),"T",n.getTranslation().map(v=>+v.toFixed(3)),"children",n.listChildren().length,"mesh",!!n.getMesh());
 }
}
