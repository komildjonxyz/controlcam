// Hand-reviewed foot positions for the prerecorded demo only, in 1280 × 720.
// The arrays in tracks.js stay untouched so raw LibreYOLO26 output remains inspectable.
const reviewed=tracks.map(r=>({...r,p:[...r.p],review:[false,false]}))
function markTrack(i,who,x,y){
 reviewed[i].p[who]=[x,y]
 reviewed[i].review[who]=true
}
for(const [i,x,y] of [
 [33,564,380],[35,618,448],[101,685,254],[102,715,239],[103,746,222],[104,771,216],
 [149,1125,438],[151,1093,340],[152,1014,298],[153,949,276],[154,907,266],
 [181,843,254],[182,790,253],[183,716,253],[184,626,264],[185,551,260],
 [186,481,251],[187,431,248],[204,472,256],[205,510,285],[206,561,312],
 [207,642,349],[209,798,364],[210,865,328],[239,805,250],[240,587,328],[241,565,344],
 [269,432,247],[270,430,247],[271,432,247],[351,885,490]
])markTrack(i,0,x,y)
for(const [i,x,y] of [
 [55,685,215],[56,677,213],[83,691,212],[84,697,212],[85,699,212],[86,693,212],[87,682,219],
 [147,601,443],[205,512,235],[218,365,329],[220,316,408],[235,416,576],[239,384,637],[243,391,638],
 [267,594,249],[353,716,214],[354,701,214],[355,683,218]
])markTrack(i,1,x,y)

// Last turn at the bar is obscured by the lamp. Only the demo uses these anchors.
markTrack(348,1,665,206)
markTrack(357,1,636,216)
markTrack(359,1,596,229)
// Bridge bounded gaps of at most 1.5 s in this recording. Never modify raw boxes.
for(let who=0;who<2;who++){
 let last=-1
 for(let i=0;i<reviewed.length;i++){
  const right=reviewed[i].p[who]
  if(!right)continue
  if(last>=0 && i-last<=7){
   const left=reviewed[last].p[who]
   for(let j=last+1;j<i;j++){
    const a=(j-last)/(i-last)
    markTrack(j,who,...left.map((x,k)=>Math.round(x+(right[k]-x)*a)))
   }
  }
  last=i
 }
}
