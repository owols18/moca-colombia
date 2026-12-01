const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const root=path.resolve(__dirname, "..");
const req=createRequire(path.join(root,'package.json')),ts=req('typescript'),sharp=createRequire(req.resolve('next/package.json'))('sharp');
function load(name){const m={exports:{}};new Function('exports','module',ts.transpileModule(fs.readFileSync(path.join(root,'src/components/home',name+'.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m.exports,m);return m.exports;}
const {getMountainFrame,getMountainWidths,MOUNTAIN_LAYERS}=load('mountainMotion'),{getMissionMountainY}=load('missionMotion');
const assets=JSON.parse(fs.readFileSync(path.join(root,'content/en/home.json'),'utf8')).partB.mountains;
(async()=>{
 const alpha=await Promise.all(assets.map(a=>sharp(path.join(root,'public',a.src)).extractChannel('alpha').raw().toBuffer()));
 for(const [w,h] of [[2560,1440],[1920,1080],[1440,900],[1194,834],[834,1194],[844,390],[390,803]]){
  const widths=getMountainWidths(w,h),heights=widths.map((width,i)=>width*assets[i].height/assets[i].width);
  for(const section of ['B','B1'])for(let step=0;step<=100;step++){
   const progress=section==='B'?.18+.82*step/100:1,mission=section==='B1'?step/100:0;
   const f=getMountainFrame(progress,heights[0]/h*100,w>h&&h<=500);
   for(let col=0;col<=100;col++){
    const x=(w-1)*col/100,y=h-2;let opacity=0;
    f.layers.forEach((layer,i)=>{
     const scale=f.cameraScale,width=widths[i]*scale,height=heights[i]*scale;
     const left=w/2+(w*MOUNTAIN_LAYERS[i].shift-widths[i]/2)*scale;
     const top=getMissionMountainY(i,layer.yVh,MOUNTAIN_LAYERS[i].top,mission)/100*h*scale;
     const sx=Math.floor((x-left)/width*assets[i].width),sy=Math.floor((y-top)/height*assets[i].height);
     if(sx>=0&&sy>=0&&sx<assets[i].width&&sy<assets[i].height)opacity+=(alpha[i][sy*assets[i].width+sx]/255)*(1-opacity);
    });
    assert.ok(opacity>=.98,`${w}x${h} ${section} step ${step} x ${x} uncovered bottom ${opacity}`);
   }
  }
  console.log(`PASS ${w}x${h}: bottom remains opaque throughout mountain arrival, mission and foreground return`);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
