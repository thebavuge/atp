// A sea of keycaps, drawn with plain WebGL2. Keys dip when typed and send a ripple outward.
// Embers rise from between them, and the keys nearest the cursor lift and light up.
// A second pass bends the picture through the glass card, following the card's place on the page.
const COLS = 36, ROWS = 24, RIPPLES = 8;
const LEGENDS = ['1234567890-=', 'qwertyuiop[]', "asdfghjkl;'#", 'zxcvbnm,./?!'];
const ATLAS = LEGENDS.join('');
const SHIFT = [0, 0.5, 0.75, 0.25];

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in vec4 at; layout(location=3) in float press;
uniform mat4 vp; uniform float t; uniform vec3 cur; uniform vec3 rip[${RIPPLES}]; uniform float calm;
out vec3 N, W, L; flat out float leg, kind; out float pr;
void main(){
  vec2 c = at.xy;
  float y = (sin(c.x*.33+t*.55)*.26 + sin(c.y*.42-t*.42+c.x*.17)*.24 + sin((c.x+c.y)*.71+t*.8)*.07)*calm;
  for(int i=0;i<${RIPPLES};i++){
    float a = t-rip[i].z, d = distance(c, rip[i].xy);
    if(a>0. && a<4.) y += .34*exp(-a*1.2)*exp(-pow(d-a*4.6,2.)*.55)*smoothstep(0.,.25,a);
  }
  float near = exp(-dot(c-cur.xy,c-cur.xy)*.42)*cur.z;
  y += near*.42 - press*.36;
  L = p; N = n; W = vec3(c.x+p.x, y+p.y, c.y+p.z); leg = at.z; kind = at.w; pr = press;
  gl_Position = vp*vec4(W,1.);
}`;

// The moving backdrop: slow violet smoke on black that leans toward the cursor.
const BG = `
uniform float t; uniform vec3 mouse; uniform vec2 res;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x), mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x), f.y); }
float smoke(vec2 p){ return noise(p)*.55+noise(p*2.1+3.)*.29+noise(p*4.3+9.)*.16; }
vec3 studio(vec2 f){
  vec2 p = f/res.y, m = mouse.xy/res.y;
  vec2 w = vec2(smoke(p*1.7+vec2(t*.05,-t*.03)), smoke(p*1.7+vec2(5.2-t*.04,t*.05)));
  float s = smoke(p*2.2+w*2.4+vec2(0.,-t*.07));
  float band = exp(-pow((s-.52)*15.,2.));                   // thin bright folds in the smoke
  vec3 c = vec3(.17,.02,.60)*smoothstep(.48,.92,s)*.5 + vec3(.34,.06,1.)*band*.085;
  c += vec3(.24,.03,.95)*exp(-dot(p-m,p-m)*11.)*.3*mouse.z;
  return c + (hash(f+fract(t))-.5)*.012;                     // a little grain hides banding
}`;

const FS = `#version 300 es
precision highp float;
in vec3 N, W, L; flat in float leg, kind; in float pr;
uniform vec3 eye, cur, pool; uniform sampler2D atlas; uniform float dim;
out vec4 o; ${BG}
void main(){
  vec3 n = normalize(N), v = normalize(eye-W), r = reflect(-v,n);
  float nv = max(dot(n,v),0.), fres = pow(1.-nv,4.);
  float top = smoothstep(.75,.97,n.y);
  vec3 l = normalize(vec3(-.45,.8,.35));
  float dif = max(dot(n,l),0.);
  float down = 1.-smoothstep(.0,.60,L.y);
  vec3 violet = vec3(.29,.03,1.), pink = vec3(.62,.27,1.);
  float near = exp(-dot(W.xz-cur.xy,W.xz-cur.xy)*.3)*cur.z;
  vec3 c = vec3(.010,.007,.020) + vec3(.035,.022,.075)*dif*top;         // black caps
  c += violet*pow(down,1.9)*(.72+.2*sin(t*.7+W.x*.3)+near*.9);        // light rising from under the keys
  float box = smoothstep(.25,.62,r.y)*(1.-smoothstep(.35,.95,abs(r.x+.35)))*(1.-smoothstep(-.75,-.2,r.z));
  c += vec3(.42,.32,.85)*box*(.07+.5*fres) + violet*(fres*.35+near*.22);
  float edge = smoothstep(.612,.648,L.y)*(1.-smoothstep(.660,.677,L.y))*(1.-smoothstep(.93,.995,n.y));
  c += mix(violet, pink, .55+.45*n.z)*edge*(1.15+near*1.6);               // the neon rim from the logo
  vec3 lit = mix(vec3(.66,.32,1.), vec3(1.), clamp(.5-L.z*1.25,0.,1.)); // the logo's white to violet
  float on = max(pr, step(.5,kind));
  c = mix(c, lit*mix(.12,1.,smoothstep(.1,.6,L.y))*(.72+.34*dif), on*smoothstep(.0,.45,L.y));
  vec2 q = L.xz/.70+.5;
  if(top>.2 && leg>=0. && q.x>0. && q.x<1. && q.y>0. && q.y<1.){
    float m = texture(atlas,(vec2(mod(leg,8.),floor(leg/8.))+q)/8.).a;
    vec3 ink = mix(mix(vec3(.70,.42,1.), vec3(1.), clamp(.62-L.z*2.,0.,1.)), vec3(.02,.0,.06), on);
    c = mix(c, ink, m*.92);
  }
  vec3 bg = studio(gl_FragCoord.xy);
  float far = smoothstep(9.,21.,distance(eye,W));
  vec2 g = gl_FragCoord.xy/res-pool.xy;                      // keys melt away behind the headline
  float quiet = pool.z*(1.-smoothstep(.45,1.25,length(g*(res.x>res.y ? vec2(2.1,2.1) : vec2(.8,2.5)))));
  o = vec4(mix(c, bg, max(max(far, quiet), dim)),1.);
}`;

const QUAD = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1.,.9999,1.); }`;
const BACK = `#version 300 es
precision highp float; out vec4 o; ${BG}
void main(){ o = vec4(studio(gl_FragCoord.xy),1.); }`;

// Embers: each drifts up on its own path and is pushed aside by the cursor.
const EMBER = `#version 300 es
layout(location=0) in vec4 seed; layout(location=1) in vec2 goal;
uniform vec4 word; uniform float form; uniform int loose;
uniform float t, dpr, amount; uniform vec2 res; uniform vec3 mouse; uniform float scroll;
out float a; out float heat;
void main(){
  float depth = .35+seed.z*.9, life = fract(seed.y + t*(.012+.03*seed.w)*depth);
  vec2 f = vec2(fract(seed.x + sin(t*.21+seed.w*40.)*.02 + life*(seed.z-.5)*.12), fract(life + scroll*depth*.35))*res;
  float k = smoothstep(0.,1.,clamp(form*1.7-seed.x*.7,0.,1.)); // each one leaves for its place in the word at its own time
  vec2 to = word.xy+goal*word.zw + vec2(sin(t*1.3+seed.y*30.),cos(t*1.1+seed.x*30.))*1.6*dpr;
  f = mix(f, to, k) + vec2(-(to-f).y,(to-f).x)*k*(1.-k)*.7;
  vec2 d = f-mouse.xy; float r = length(d)/dpr;
  f += d/max(length(d),1.)*exp(-r/95.)*85.*dpr*mouse.z;
  float close = exp(-r/170.)*mouse.z;
  float size = mix((1.6+5.5*seed.w*seed.w*depth)*(1.+close*1.1), max(1.5,word.z/dpr/330.)*(.75+.7*seed.w*seed.w), k);
  a = (.25+.75*abs(sin(t*(.5+seed.w)+seed.x*50.)))*mix(smoothstep(0.,.08,life)*(1.-smoothstep(.8,1.,life))*(.6+close), .85, k)*amount*(gl_VertexID<loose ? 1. : k);
  heat = mix(seed.w, smoothstep(.1,.8,goal.y), k); gl_PointSize = size*3.*dpr; gl_Position = vec4(f/res*2.-1.,0.,1.);
}`;
const EMBER_FS = `#version 300 es
precision highp float; in float a, heat; out vec4 o;
void main(){ float r = length(gl_PointCoord-.5)*2.; float core = (1.-smoothstep(.22,.38,r)), halo = exp(-r*r*5.)*(1.-smoothstep(.7,1.,r));
  o = vec4((mix(vec3(.62,.30,1.), vec3(1.,.95,1.), heat)*core + vec3(.35,.05,1.)*halo*.55)*a, 0.); }`;

const GLASS = `#version 300 es
precision highp float;
uniform sampler2D img; uniform vec2 res; uniform vec4 card; uniform float rad, dpr;
out vec4 o;
float sd(vec2 p, vec2 b){ vec2 q = abs(p)-b+rad; return min(max(q.x,q.y),0.)+length(max(q,0.))-rad; }
void main(){
  vec2 f = gl_FragCoord.xy, uv = f/res;
  vec3 c = textureLod(img,uv,0.).rgb, glow = vec3(0.);
  for(int i=0;i<4;i++){ vec2 j = vec2(float(i%2),float(i/2))-.5; for(float l=3.;l<7.;l++) glow += textureLod(img,uv+j*exp2(l)/res,l).rgb; }
  c += glow*.045;
  if(card.z>0.){
    vec2 h = card.zw*.5, p = f-(card.xy+h);
    float d = sd(p,h);
    float a = max(d,0.)/dpr;
    c *= 1.-.72*exp(-a/30.)*step(0.,d);                      // dark around the card, so its frame stands out
    c += (vec3(.27,.02,1.)*(.6*exp(-a/9.)+.42*exp(-a/34.)) + vec3(.12,.0,.5)*.35*exp(-a/90.))*step(0.,d);
    if(d<0.){
      vec2 e = vec2(1.,0.);
      vec2 g = vec2(sd(p+e.xy,h)-sd(p-e.xy,h), sd(p+e.yx,h)-sd(p-e.yx,h));
      g /= max(length(g),1e-4);
      float k = pow(1.-clamp(-d/(54.*dpr),0.,1.),2.2);      // thick at the rim, flat in the middle
      vec2 bend = -g*k*96.*dpr - p*.07;
      vec3 s = vec3(0.);
      for(int i=0;i<10;i++){
        float a = float(i)*2.4; vec2 j = vec2(cos(a),sin(a))*sqrt(float(i)+.5)*mix(3.4,.6,k)*dpr;
        s += vec3(textureLod(img,(f+bend*1.05+j)/res,0.).r, textureLod(img,(f+bend+j)/res,0.).g, textureLod(img,(f+bend*.95+j)/res,0.).b);
      }
      s /= 10.;
      s = mix(s*1.15, vec3(.004,.0,.012), .76*(1.-k));
      s += vec3(.76,.38,1.)*(1.-smoothstep(0.,2.4*dpr,-d))*.95 + vec3(.25,.02,.9)*exp(d/(11.*dpr))*.5; // the logo's neon frame
      c = mix(c, s, (1.-smoothstep(-1.2*dpr,0.,d)));
    }
  }
  o = vec4(c,1.);
}`;

const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function viewProjection(eye, look, fov, aspect) {
  const z = norm(eye.map((e, i) => e - look[i])), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
  const f = 1 / Math.tan(fov / 2), near = 0.5, far = 60, A = (far + near) / (near - far), B = (2 * far * near) / (near - far);
  const r = [[...x, -dot(x, eye)], [...y, -dot(y, eye)], [...z, -dot(z, eye)]], out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    out[c * 4] = (f / aspect) * r[0][c]; out[c * 4 + 1] = f * r[1][c];
    out[c * 4 + 2] = A * r[2][c] + (c === 3 ? B : 0); out[c * 4 + 3] = -r[2][c];
  }
  return out;
}

// One keycap: rounded-square rings stacked from skirt to a slightly dished top.
function capMesh() {
  const S = 40, rings = [[0.47, 0, 5.5], [0.465, 0.1, 5.5], [0.405, 0.52, 5], [0.392, 0.6, 5], [0.368, 0.655, 5], [0.335, 0.675, 5], [0.24, 0.662, 4], [0.12, 0.652, 3], [0.001, 0.65, 2]];
  const pos = [], idx = [];
  for (const [r, y, e] of rings) for (let i = 0; i < S; i++) {
    const a = (i / S) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), k = r / (Math.abs(c) ** e + Math.abs(s) ** e) ** (1 / e);
    pos.push([c * k, y, s * k]);
  }
  const nrm = pos.map(() => [0, 0, 0]);
  const tri = (a, b, c) => {
    idx.push(a, b, c);
    const u = pos[b].map((v, i) => v - pos[a][i]), w = pos[c].map((v, i) => v - pos[a][i]), n = cross(u, w);
    for (const q of [a, b, c]) for (let i = 0; i < 3; i++) nrm[q][i] += n[i];
  };
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < S; i++) {
    const a = j * S + i, b = j * S + ((i + 1) % S);
    tri(a, a + S, b); tri(b, a + S, b + S);
  }
  return { verts: new Float32Array(pos.flatMap((p, i) => [...p, ...norm(nrm[i])])), idx: new Uint16Array(idx) };
}

// Points spread evenly over the word "atp.", as fractions of its box.
function wordPoints(n) {
  const c = document.createElement('canvas'); c.width = 900; c.height = 400;
  const g = c.getContext('2d', { willReadFrequently: true }); g.font = '900 300px Archivo, sans-serif'; try { g.fontStretch = 'expanded'; } catch {} g.textBaseline = 'alphabetic'; g.fillText('atp.', 40, 290);
  const px = g.getImageData(0, 0, 900, 400).data, spots = [];
  let x0 = 900, x1 = 0, y0 = 400, y1 = 0;
  for (let y = 0; y < 400; y += 2) for (let x = 0; x < 900; x += 2) if (px[(y * 900 + x) * 4 + 3] > 128) { spots.push([x, y]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const pts = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const [x, y] = spots[Math.floor(((i + Math.random()) / n) * spots.length)] || [0, 0]; pts[i * 2] = (x - x0) / (x1 - x0); pts[i * 2 + 1] = (y1 - y) / (y1 - y0); }
  return { pts, aspect: (y1 - y0) / (x1 - x0) };
}

export async function createScene(canvas, { word = null, card = null, still = false, keys = true, view = () => ({ travel: 0, dim: 0 }) } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader failed');
    return { p, u: new Proxy({}, { get: (c, k) => (k in c ? c[k] : (c[k] = gl.getUniformLocation(p, k))) }) };
  };
  const caps = program(VS, FS), back = program(QUAD, BACK), glass = program(QUAD, GLASS), embers = program(EMBER, EMBER_FS);

  await Promise.race([document.fonts.load('900 60px Archivo'), new Promise((r) => setTimeout(r, 1500))]);
  const a = document.createElement('canvas'); a.width = a.height = 1024;
  const g = a.getContext('2d'); g.font = '900 68px Archivo, sans-serif'; try { g.fontStretch = 'expanded'; } catch {} g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  [...ATLAS].forEach((ch, i) => g.fillText(ch, (i % 8) * 128 + 64, Math.floor(i / 8) * 128 + 68));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  const { verts, idx } = capMesh(), vao = gl.createVertexArray(), empty = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buffer = (target, data, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, usage); return b; };
  buffer(gl.ARRAY_BUFFER, verts);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  buffer(gl.ELEMENT_ARRAY_BUFFER, idx);
  const count = COLS * ROWS, info = new Float32Array(count * 4), press = new Float32Array(count), held = new Float32Array(count);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c, row = r % 4, x = c - COLS / 2 + SHIFT[row], z = r - ROWS + 8;
    info.set([x, z, row * 12 + (c % 12), (r * 7 + c * 5) % 41 === 0 ? 1 : 0], i * 4);
  }
  buffer(gl.ARRAY_BUFFER, info);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(2, 1);
  const pressBuffer = buffer(gl.ARRAY_BUFFER, press, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(3, 1);

  const LOOSE = innerWidth < 700 ? 150 : 320, EMBERS = word ? (innerWidth < 700 ? 1200 : 3200) : LOOSE, shape = wordPoints(EMBERS), emberVao = gl.createVertexArray();
  gl.bindVertexArray(emberVao); buffer(gl.ARRAY_BUFFER, new Float32Array(EMBERS * 4).map(() => Math.random()));
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  buffer(gl.ARRAY_BUFFER, shape.pts); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

  // Where the cursor is, and where its light has got to: the light trails behind.
  const aim = { x: 0, y: 0, on: 0 }, light = { x: innerWidth / 2, y: innerHeight / 2, on: 0 };
  if (!still) {
    addEventListener('pointermove', (e) => { if (!light.on && !aim.on) { light.x = e.clientX; light.y = e.clientY; } aim.x = e.clientX; aim.y = e.clientY; aim.on = 1; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { aim.on = 0; });
    addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') aim.on = 0; });
  }
  const ripples = new Float32Array(RIPPLES * 3).fill(-99); let nextRipple = 0;
  let w = 0, h = 0, dpr = 1, quality = 1, msaa, resolved, tex;
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2) * quality;
    const nw = Math.max(1, Math.round(canvas.clientWidth * dpr)), nh = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (nw === w && nh === h) return;
    w = canvas.width = nw; h = canvas.height = nh;
    for (const f of [msaa, resolved]) if (f) gl.deleteFramebuffer(f.fb);
    for (const b of msaa?.rb || []) gl.deleteRenderbuffer(b);
    if (tex) gl.deleteTexture(tex);
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), rb = [gl.createRenderbuffer(), gl.createRenderbuffer()];
    msaa = { fb: gl.createFramebuffer(), rb }; gl.bindFramebuffer(gl.FRAMEBUFFER, msaa.fb);
    [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([fmt, at], i) => {
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, rb[i]);
    });
    gl.activeTexture(gl.TEXTURE1); tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.activeTexture(gl.TEXTURE0);
    resolved = { fb: gl.createFramebuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, resolved.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  }

  let clock = 6, last = 0, travel = null, formed = 0;
  function draw(ms) {
    const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms; clock += dt;
    resize();
    const v = view(), ease = 1 - Math.exp(-dt * 5);
    travel = travel === null || still ? v.travel : travel + (v.travel - travel) * ease;
    for (let i = 0; i < count; i++) {
      held[i] = Math.max(0, held[i] - dt);
      press[i] += ((held[i] > 0 ? 1 : 0) - press[i]) * (1 - Math.exp(-dt * (held[i] > 0 ? 34 : 9)));
    }
    const follow = 1 - Math.exp(-dt * 7);
    light.x += (aim.x - light.x) * follow * (aim.on ? 1 : 0); light.y += (aim.y - light.y) * follow * (aim.on ? 1 : 0); light.on += (aim.on - light.on) * (1 - Math.exp(-dt * 4));
    const mix = (p, q) => p + (q - p) * travel, narrow = w / h < 0.9;
    const eye = [mix(0.6 + Math.sin(clock * 0.11) * 0.35, -1), mix(narrow ? 6.4 : 4.9, 11), mix(narrow ? 9.6 : 8.4, 1.6)];
    const look = [mix(-0.2, 0), 0, mix(narrow ? 0.4 : 0.6, 0)];
    // Follow the cursor's line of sight down to the tops of the keys.
    const fov = narrow ? 0.95 : 0.72, bz = norm(eye.map((e, i) => e - look[i])), bx = norm(cross([0, 1, 0], bz)), by = cross(bz, bx), th = Math.tan(fov / 2);
    const nx = ((light.x / innerWidth) * 2 - 1) * th * (w / h), ny = (1 - (light.y / innerHeight) * 2) * th;
    const ray = [0, 1, 2].map((i) => bx[i] * nx + by[i] * ny - bz[i]), k = ray[1] < -0.02 ? (0.6 - eye[1]) / ray[1] : 1e3;
    const backdrop = (u) => { gl.uniform1f(u.t, clock); gl.uniform2f(u.res, w, h); gl.uniform3f(u.mouse, light.x * dpr, h - light.y * dpr, light.on); };
    gl.bindFramebuffer(gl.FRAMEBUFFER, msaa.fb); gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.useProgram(back.p); gl.bindVertexArray(empty); backdrop(back.u); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (keys && v.dim < 0.995) {
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.useProgram(caps.p); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, pressBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, press);
      gl.uniformMatrix4fv(caps.u.vp, false, viewProjection(eye, look, fov, w / h));
      backdrop(caps.u); gl.uniform3f(caps.u.cur, eye[0] + ray[0] * k, eye[2] + ray[2] * k, light.on * (1 - v.dim)); gl.uniform1f(caps.u.calm, mix(1, 0.45)); gl.uniform3fv(caps.u.rip, ripples);
      gl.uniform3fv(caps.u.eye, eye); gl.uniform1i(caps.u.atlas, 0); gl.uniform1f(caps.u.dim, v.dim);
      const spot = [w > h ? 0.16 : 0.45, w > h ? 0.68 : 0.76], wb = word?.getBoundingClientRect(); // dark behind the headline, or behind the word once it forms
      if (wb?.width) { spot[0] += ((wb.left + wb.width / 2) / innerWidth - spot[0]) * formed; spot[1] += (1 - (wb.top + wb.height / 2) / innerHeight - spot[1]) * formed; }
      gl.uniform3f(caps.u.pool, ...spot, 0.94 * (1 - travel * (1 - formed)));
      gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, count);
      gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(embers.p); gl.bindVertexArray(emberVao); backdrop(embers.u);
    gl.uniform1f(embers.u.dpr, dpr); gl.uniform1f(embers.u.scroll, scrollY / innerHeight); gl.uniform1f(embers.u.amount, 1); gl.uniform1i(embers.u.loose, LOOSE);
    const wr = word?.getBoundingClientRect(), goalForm = wr && wr.width ? v.word ?? 0 : 0;
    formed = still ? goalForm : formed + (goalForm - formed) * (1 - Math.exp(-dt * 2.2));
    gl.uniform1f(embers.u.form, formed);
    if (wr) { const ww = wr.width * dpr, wh = ww * shape.aspect; gl.uniform4f(embers.u.word, wr.left * dpr, h - (wr.top + wr.height / 2) * dpr - wh / 2, ww, wh); }
    gl.drawArrays(gl.POINTS, 0, EMBERS); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msaa.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resolved.fb);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE1); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0); // smaller copies make the glow
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(glass.p); gl.bindVertexArray(empty);
    gl.uniform1i(glass.u.img, 1); gl.uniform2f(glass.u.res, w, h); gl.uniform1f(glass.u.dpr, dpr);
    const b = card?.getBoundingClientRect(), on = b && b.width && b.bottom > -80 && b.top < innerHeight + 80;
    if (on) gl.uniform4f(glass.u.card, b.left * dpr, h - b.bottom * dpr, b.width * dpr, b.height * dpr); else gl.uniform4f(glass.u.card, 0, 0, 0, 0);
    gl.uniform1f(glass.u.rad, 40 * dpr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let raf = 0, dead = false, slow = 0, prev = 0;
  function loop(ms) {
    if (!canvas.isConnected) { dead = true; gl.getExtension('WEBGL_lose_context')?.loseContext(); return; }
    raf = requestAnimationFrame(loop);
    const gap = ms - prev; prev = ms;
    slow = gap > 26 && gap < 3000 ? slow + (gap > 90 ? 6 : 1) : Math.max(0, slow - 1);
    if (slow > 40 && quality > 0.5) { quality -= 0.2; slow = 0; } // fewer pixels rather than fewer frames
    else if (slow > 40 && gap > 90) { // far too slow even so: hold the picture still and redraw only on scroll
      stop(); held.fill(0); start = () => {}; let queued = 0;
      addEventListener('scroll', () => { if (!queued && canvas.isConnected) queued = requestAnimationFrame((t) => { queued = 0; travel = null; draw(t); }); }, { passive: true });
      return;
    }
    draw(ms);
  }
  let start = () => { if (!dead && !raf && !still) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  canvas.addEventListener('webglcontextlost', () => { dead = true; stop(); if (canvas.isConnected) document.documentElement.classList.remove('has-scene'); });
  draw(performance.now());
  if (still) { const again = () => draw(performance.now()); addEventListener('resize', again); addEventListener('scroll', again, { passive: true }); new ResizeObserver(() => { if (canvas.isConnected) again(); }).observe(document.body); }
  start();
  document.documentElement.classList.add('has-scene');

  return {
    // Presses the copy of this key nearest the middle of the view.
    type(ch, spread = 0) {
      if (still || dead) return;
      const leg = ATLAS.indexOf(ch.toLowerCase());
      const fx = innerWidth < 900 ? 0 : -1.8, fz = 2.6;
      let best = -1, score = 1e9;
      for (let i = 0; i < count; i++) {
        if (leg >= 0 && info[i * 4 + 2] !== leg) continue;
        const d = Math.hypot(info[i * 4] - fx, (info[i * 4 + 1] - fz) * 1.3) + Math.random() * (leg < 0 ? 5 : spread);
        if (d < score) { score = d; best = i; }
      }
      held[best] = 0.09;
      ripples.set([info[best * 4], info[best * 4 + 1], clock], nextRipple * 3);
      nextRipple = (nextRipple + 1) % RIPPLES;
    },
  };
}
