"""Executa o shader de produção no WebGL2. Requer Chromium e Playwright."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from shutil import which

shader = (Path(__file__).resolve().parents[1] / "render.js").read_text().split("const VS_MAN=`")[1].split("`;")[0]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"), args=["--enable-unsafe-swiftshader"])
    page = browser.new_page()
    result = page.evaluate(r"""source=>{
 const gl=document.createElement('canvas').getContext('webgl2');
 const p=gl.createProgram();
 for(const [type,code] of [[gl.VERTEX_SHADER,source],[gl.FRAGMENT_SHADER,'out vec4 c;void main(){c=vec4(1.);}']]){
  const s=gl.createShader(type);
  gl.shaderSource(s,'#version 300 es\nprecision highp float;precision highp int;\n'+code);
  gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);
 }
 gl.transformFeedbackVaryings(p,['gl_Position'],gl.INTERLEAVED_ATTRIBS);
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);
 const u=n=>gl.getUniformLocation(p,n);
 gl.uniformMatrix4fv(u('uVP'),false,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 gl.vertexAttrib3f(1,0,0,1);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
 const out=gl.createBuffer();
 gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,out);
 gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,48,gl.STREAM_READ);
 gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,out);
 gl.enable(gl.RASTERIZER_DISCARD);
 function pose(b,a,unit){
  const c=Math.cos(a),s=Math.sin(a),data=new Float32Array(76*4);
  data.set([c,-s,0,0,s,c,0,0,0,0,1,0],12*b);
  data.set([1,0,0,0,0,1,0,.29,0,0,1,0],60);
  data[303]=1;
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,76,1,0,gl.RGBA,gl.FLOAT,data);
  gl.uniform1i(u(unit?'uOld':'uB'),unit);
 }
 let erro=0,linha=0,amostras=0;
 for(const [b,L] of [[19,.86],[20,.34],[12,1.52],[21,1.05],[23,2.3]]){
  gl.vertexAttrib2f(2,b,0);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,0,0,L/2,0,0,L,0]),gl.STATIC_DRAW);
  for(const ang of [0,45,90,135,179.99,180,-135]){
   pose(b,0,0);pose(b,ang*Math.PI/180,1);
   let ref;
   for(const t of [0,.25,.5,.75,1]){
    gl.uniform1f(u('uPrev'),t);
    gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,3);gl.endTransformFeedback();
    const v=new Float32Array(12);gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,v);
    const d=Math.hypot(v[8]-v[0],v[9]-v[1],v[10]-v[2]);
    if(!t)ref=d;
    if(!(ref>.9*L&&Number.isFinite(d)))throw Error('arma ausente '+[b,ang,t,d,gl.getError(),...v]);
    erro=Math.max(erro,Math.abs(d-ref));
    for(let i=0;i<3;i++)linha=Math.max(linha,Math.abs(v[i+4]-(v[i]+v[i+8])/2));
    if(t===.5&&Math.abs(ang)>=90&&Math.abs(v[8])<.4*L)throw Error('giro não ocorreu');
    amostras++;
   }
  }
 }
 return {amostras,erro,linha,gl:gl.getError()};
}""", shader)
    print(result)
    assert result["gl"] == 0 and max(result["erro"], result["linha"]) < 1e-5
    browser.close()
