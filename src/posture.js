const point=(landmarks,index)=>landmarks?.[index];
const visible=p=>p&&(p.visibility??1)>=.5;

export function readAlignment(landmarks,baseline){
  const nose=point(landmarks,0),leftEar=point(landmarks,7),rightEar=point(landmarks,8),leftShoulder=point(landmarks,11),rightShoulder=point(landmarks,12),leftHip=point(landmarks,23),rightHip=point(landmarks,24);
  const key=[nose,leftEar,rightEar,leftShoulder,rightShoulder,leftHip,rightHip];
  if(key.some(p=>!visible(p)))return{postureType:'Find a clear side-to-side view',score:null,confidence:key.filter(visible).length/key.length,metrics:null};
  const shoulderWidth=Math.max(.01,Math.abs(rightShoulder.x-leftShoulder.x));
  const shoulderX=(leftShoulder.x+rightShoulder.x)/2,shoulderY=(leftShoulder.y+rightShoulder.y)/2;
  const hipX=(leftHip.x+rightHip.x)/2,hipY=(leftHip.y+rightHip.y)/2;
  const headX=(leftEar.x+rightEar.x)/2;
  const shoulderTilt=Math.atan2(rightShoulder.y-leftShoulder.y,rightShoulder.x-leftShoulder.x)*180/Math.PI;
  const torsoTilt=Math.atan2(shoulderX-hipX,Math.max(.02,hipY-shoulderY))*180/Math.PI;
  const headOffset=(headX-shoulderX)/shoulderWidth;
  const raw={headOffset,shoulderTilt,torsoTilt};
  if(!baseline)return{postureType:'Calibrate your comfortable position',score:null,confidence:key.reduce((sum,p)=>sum+(p.visibility??1),0)/key.length,metrics:{head:0,shoulders:0,torso:0},raw};
  const head=Math.abs(headOffset-baseline.headOffset),shoulders=Math.abs(shoulderTilt-baseline.shoulderTilt),torso=Math.abs(torsoTilt-baseline.torsoTilt);
  const score=Math.max(0,Math.min(100,Math.round(100-Math.min(34,head*155)-Math.min(35,shoulders*2.1)-Math.min(31,torso*2.2))));
  let postureType='Near your reference';
  const flags=[];
  if(head>.15)flags.push('Head shifted');
  if(shoulders>11)flags.push('Shoulder tilt');
  if(torso>11)flags.push('Side lean');
  if(flags.length)postureType=flags.join(' · ');
  return{postureType,score,confidence:key.reduce((sum,p)=>sum+(p.visibility??1),0)/key.length,metrics:{head,shoulders,torso},raw};
}

export function captureBaseline(landmarks){const result=readAlignment(landmarks,null);if(!result.raw)throw new Error('Move until your head, shoulders, and hips are clearly visible.');return{...result.raw,capturedAt:new Date().toISOString()};}
