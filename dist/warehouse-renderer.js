// Both renderers use the same scene geometry, camera, and lighting.
const faces = [
  [[0,1,0], [[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]]],
  [[0,-1,0], [[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]]],
  [[0,0,1], [[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],
  [[0,0,-1], [[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]],
  [[1,0,0], [[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]],
  [[-1,0,0], [[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]]
];
const cube = faces.flatMap(([normal, corners]) => [0,1,2,0,2,3].flatMap(i => [...corners[i], ...normal]));

const vertex = `
attribute vec3 aPosition, aNormal;
uniform vec3 uPosition, uSize, uColor;
uniform float uAngle, uGlow;
uniform mat4 uViewProjection;
varying vec3 vColor, vWorld;
void main(){
  float c=cos(uAngle), s=sin(uAngle);
  mat3 rotation=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
  vWorld = rotation * (aPosition * uSize * .5) + uPosition;
  vec3 n=rotation*aNormal;
  float light=.55+.49*max(0.,dot(n,normalize(vec3(-.53,.76,.51))));
  vColor=uColor*mix(light,1.,uGlow);
  gl_Position=uViewProjection*vec4(vWorld,1.);
}`;
const fragment = `
precision mediump float;
varying vec3 vColor, vWorld;
void main(){
  vec3 color=vColor+vec3(.014,.017,.022);
  float mist=clamp((-vWorld.z-3.)*.026,0.,.16);
  gl_FragColor=vec4(mix(color,vec3(.10,.15,.23),mist),1.);
}`;
const colors = new Map();
function rgb(hex) {
  if (!colors.has(hex)) {
    const n = parseInt(hex.replace('#',''),16);
    colors.set(hex, [(n >> 16)/255, ((n >> 8)&255)/255, (n&255)/255]);
  }
  return colors.get(hex);
}
function normalize(v) {
  const length = Math.hypot(...v);
  return v.map(axis => axis / length);
}
function cross(a,b) {
  return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
}
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

function camera(width,height,eye,target) {
  const back=normalize(eye.map((value,i)=>value-target[i]));
  const right=normalize(cross([0,1,0],back));
  const up=cross(back,right);
  const aspect=width/height;
  const vertical=Math.min(1.59,Math.max(.50,.88/aspect));
  const sx=1/(vertical*aspect),sy=1/vertical;
  const near=.16, far=62;
  const depth=(far+near)/(near-far), offset=2*far*near/(near-far);
  const distance=dot(back,eye);
  return new Float32Array([
    right[0]*sx,up[0]*sy,back[0]*depth,-back[0],
    right[1]*sx,up[1]*sy,back[1]*depth,-back[1],
    right[2]*sx,up[2]*sy,back[2]*depth,-back[2],
    -dot(right,eye)*sx,-dot(up,eye)*sy,-distance*depth+offset,distance
  ]);
}

const cameraDepth=(m,[x,y,z])=>m[3]*x+m[7]*y+m[11]*z+m[15];

function clipFace(m,points) {
  const clipped=[];
  for(let i=0;i<points.length;i++) {
    const prev=points[(i+points.length-1)%points.length],point=points[i];
    const a=cameraDepth(m,prev),b=cameraDepth(m,point);
    if((a<.163)!==(b<.163)) {
      const t=(.163-a)/(b-a);
      clipped.push(prev.map((value,axis)=>value+(point[axis]-value)*t));
    }
    if(b>=.163) clipped.push(point);
  }
  return clipped;
}

function resize(canvas,width,height,maxRatio) {
  const ratio = Math.min(window.devicePixelRatio || 1,maxRatio);
  const w = Math.max(1,Math.round(width*ratio)), h = Math.max(1,Math.round(height*ratio));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

function screen(m,x,y,z) {
  const w=cameraDepth(m,[x,y,z]);
  if(w<=.16) return null;
  return [.5+.5*(m[0]*x+m[4]*y+m[8]*z+m[12])/w,.5-.5*(m[1]*x+m[5]*y+m[9]*z+m[13])/w];
}

export function createRenderer(canvas, software=false) {
  if (software) return createSoftwareRenderer(canvas);
  const gl = canvas.getContext('webgl', { alpha:true, antialias:true });
  if (!gl) return createSoftwareRenderer(canvas);
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  const geometry = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,geometry);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(cube),gl.STATIC_DRAW);
  for (const [name,offset] of [['aPosition',0],['aNormal',12]]) {
    const loc = gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset);
  }
  const uniforms = Object.fromEntries(['uPosition','uSize','uColor','uAngle','uGlow','uViewProjection'].map(name => [name,gl.getUniformLocation(program,name)]));
  let matrix;

  function begin({ width, height, eye, target }) {
    resize(canvas,width,height,1.65);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(.10,.16,.18,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    matrix = camera(width,height,eye,target);
    gl.uniformMatrix4fv(uniforms.uViewProjection,false,matrix);
  }

  function box(x,y,z,w,h,d,color,angle=0,glow=0) {
    gl.uniform3f(uniforms.uPosition,x,y,z);
    gl.uniform3f(uniforms.uSize,w,h,d);
    gl.uniform3fv(uniforms.uColor,typeof color === 'string' ? rgb(color) : color);
    gl.uniform1f(uniforms.uAngle,angle);
    gl.uniform1f(uniforms.uGlow,glow);
    gl.drawArrays(gl.TRIANGLES,0,36);
  }

  return { begin, box, project:(x,y,z) => screen(matrix,x,y,z), end:() => {} };
}

// CPU projection keeps the same interactive 3D world available without WebGL.
function createSoftwareRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha:true });
  if (!ctx) throw new Error('Canvas 2D tidak tersedia di browser ini.');
  const light = normalize([-.53,.76,.51]);
  const batch = [];
  let matrix, width, height, eye;

  function begin(view) {
    resize(canvas,view.width,view.height,1.35);
    width=canvas.width;
    height=canvas.height;
    eye=view.eye;
    matrix=camera(view.width,view.height,view.eye,view.target);
    batch.length=0;
  }

  function box(x,y,z,w,h,d,color,angle=0,glow=0) {
    const layer=y<-.045 ? 0 : y<=.11 && h<.17 ? 1 : 2;
    const span=Math.max(w,d);
    if (layer===2 && angle===0 && span>1.8 && Math.min(w,d)<1.7) {
      const parts=Math.ceil(span/1.4), step=span/parts;
      for(let i=0;i<parts;i++) {
        const offset=(i+.5)*step-span/2;
        if(w>d) box(x+offset,y,z,step,h,d,color,0,glow);
        else box(x,y,z+offset,w,h,step,color,0,glow);
      }
      return;
    }
    const c=Math.cos(angle), s=Math.sin(angle);
    const base=typeof color==='string' ? rgb(color) : color;
    const mist=Math.min(.16,Math.max(0,(-z-3)*.026));
    for(const [[nx,ny,nz],corners] of faces) {
      const rx=c*nx+s*nz, rz=-s*nx+c*nz;
      const face=[x+c*nx*w*.5+s*nz*d*.5,y+ny*h*.5,z-s*nx*w*.5+c*nz*d*.5];
      if(rx*(eye[0]-face[0])+ny*(eye[1]-face[1])+rz*(eye[2]-face[2])<=0) continue;
      const shade=.55+.49*Math.max(0,rx*light[0]+ny*light[1]+rz*light[2]);
      const opacity=shade+(1-shade)*glow;
      const points=corners.map(([a,b,f])=>{
        const bx=a*w*.5,bz=f*d*.5;
        return [x+c*bx+s*bz,y+b*h*.5,z-s*bx+c*bz];
      });
      const projected=clipFace(matrix,points).map(point=>screen(matrix,...point));
      if(projected.length<3) continue;
      const distance=cameraDepth(matrix,face);
      const fill=base.map((value,i) => Math.round(Math.min(1,(value*opacity+[.014,.017,.022][i])*(1-mist)+[.10,.15,.23][i]*mist)*255));
      batch.push({ layer, y, distance, projected, fill:`rgb(${fill.join(',')})` });
    }
  }

  function end() {
    ctx.fillStyle='#19292e';
    ctx.fillRect(0,0,width,height);
    batch.sort((a,b) => a.layer-b.layer || (a.layer<2 ? a.y-b.y : 0) || b.distance-a.distance);
    for(const face of batch) {
      ctx.fillStyle=face.fill;
      ctx.beginPath();
      for(const [x,y] of face.projected) ctx.lineTo(x*width,y*height);
      ctx.closePath();
      ctx.fill();
    }
  }

  return { begin, box, end, project:(x,y,z) => screen(matrix,x,y,z) };
}
