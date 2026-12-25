import{A as e,B as t,H as c,Q as r,S as i,T as a,Z as o,z as s}from"./vue-3jyY25pa.js";import{n}from"./app-BQpqaK7Y.js";var l={class:`home-hero-effect-lighting`},u=`
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`,d=`
precision mediump float;
uniform vec2 iResolution;
uniform float iTime;
uniform float uHue;
uniform float uXOffset;
uniform float uSpeed;
uniform float uIntensity;
uniform float uSize;

#define OCTAVE_COUNT 10

vec3 hsv2rgb(vec3 c) {
    vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0,4.0,2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
    return c.z * mix(vec3(1.0), rgb, c.y);
}

float hash11(float p) {
    p = fract(p * .1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
}

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * .1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

mat2 rotate2d(float theta) {
    float c = cos(theta);
    float s = sin(theta);
    return mat2(c, -s, s, c);
}

float noise(vec2 p) {
    vec2 ip = floor(p);
    vec2 fp = fract(p);
    float a = hash12(ip);
    float b = hash12(ip + vec2(1.0, 0.0));
    float c = hash12(ip + vec2(0.0, 1.0));
    float d = hash12(ip + vec2(1.0, 1.0));

    vec2 t = smoothstep(0.0, 1.0, fp);
    return mix(mix(a, b, t.x), mix(c, d, t.x), t.y);
}

float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < OCTAVE_COUNT; ++i) {
        value += amplitude * noise(p);
        p *= rotate2d(0.45);
        p *= 2.0;
        amplitude *= 0.5;
    }
    return value;
}

void mainImage( out vec4 fragColor, in vec2 fragCoord ) {
    vec2 uv = fragCoord / iResolution.xy;
    uv = 2.0 * uv - 1.0;
    uv.x *= iResolution.x / iResolution.y;
    uv.x += uXOffset;

    uv += 2.0 * fbm(uv * uSize + 0.8 * iTime * uSpeed) - 1.0;

    float dist = abs(uv.x);
    vec3 baseColor = hsv2rgb(vec3(uHue / 360.0, 0.7, 0.8));
    vec3 col = baseColor * pow(mix(0.0, 0.07, hash11(iTime * uSpeed)) / dist, 1.0) * uIntensity;
    col = pow(col, vec3(1.0));
    fragColor = vec4(col, 1.0);
}

void main() {
    mainImage(gl_FragColor, gl_FragCoord.xy);
}
`,f=n(e({__name:`Lightning`,props:{hue:{default:255},xOffset:{default:0},speed:{default:1},intensity:{default:1},size:{default:1}},setup(e){let n=e,f=o(`canvasRef`),p=0,m=null,h=null,g=0,_;function v(e,t){if(!m)return null;let c=m.createShader(t);return c?(m.shaderSource(c,e),m.compileShader(c),m.getShaderParameter(c,m.COMPILE_STATUS)?c:(console.error(`Shader compile error:`,m.getShaderInfoLog(c)),m.deleteShader(c),null)):null}function y(){if(!m||!h||!f.value)return;let e=f.value;m.viewport(0,0,e.width,e.height);let t=m.getUniformLocation(h,`iResolution`),c=m.getUniformLocation(h,`iTime`),r=m.getUniformLocation(h,`uHue`),i=m.getUniformLocation(h,`uXOffset`),a=m.getUniformLocation(h,`uSpeed`),o=m.getUniformLocation(h,`uIntensity`),s=m.getUniformLocation(h,`uSize`);m.uniform2f(t,e.width,e.height);let l=performance.now();m.uniform1f(c,(l-g)/1e3),m.uniform1f(r,n.hue),m.uniform1f(i,n.xOffset),m.uniform1f(a,n.speed),m.uniform1f(o,n.intensity),m.uniform1f(s,n.size),m.drawArrays(m.TRIANGLES,0,6),p=requestAnimationFrame(y)}return s(()=>{_=function(){let e=f.value;if(!e)return;let t=()=>{let t=e.getBoundingClientRect(),c=Math.min(window.devicePixelRatio||1,2),r=t.width,i=t.height,a=e.parentElement;for(;a&&(!r||!i);){if(a.offsetWidth&&a.offsetHeight){r=a.offsetWidth,i=a.offsetHeight;break}a=a.parentElement}r&&i||(r=window.innerWidth,i=window.innerHeight),r=Math.max(r,300),i=Math.max(i,300),e.width=r*c,e.height=i*c,e.style.width=`100%`,e.style.height=`100%`,e.style.display=`block`,e.style.position=`absolute`,e.style.top=`0`,e.style.left=`0`};if(t(),!(m=e.getContext(`webgl`))){console.error(`WebGL not supported`);return}let c=v(u,m.VERTEX_SHADER),r=v(d,m.FRAGMENT_SHADER);if(!c||!r||!(h=m.createProgram()))return;if(m.attachShader(h,c),m.attachShader(h,r),m.linkProgram(h),!m.getProgramParameter(h,m.LINK_STATUS)){console.error(`Program linking error:`,m.getProgramInfoLog(h));return}m.useProgram(h);let i=new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),a=m.createBuffer();m.bindBuffer(m.ARRAY_BUFFER,a),m.bufferData(m.ARRAY_BUFFER,i,m.STATIC_DRAW);let o=m.getAttribLocation(h,`aPosition`);return m.enableVertexAttribArray(o),m.vertexAttribPointer(o,2,m.FLOAT,!1,0,0),g=performance.now(),y(),window.addEventListener(`resize`,t),()=>{window.removeEventListener(`resize`,t)}}()}),t(()=>{p&&cancelAnimationFrame(p),_?.(),_=void 0,m=null,h=null}),r(()=>[n.hue,n.xOffset,n.speed,n.intensity,n.size],()=>{}),(e,t)=>(c(),a(`div`,l,[i(`canvas`,{ref_key:`canvasRef`,ref:f,class:`mix-blend-screen`},null,512)]))}}),[[`__scopeId`,`data-v-446c564e`]]);export{f as default};