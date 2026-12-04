export const defs = `
  <linearGradient id="wool" x1=".16" y1=".89" x2=".8" y2=".04">
    <stop stop-color="#6c3e3b"/><stop offset=".46" stop-color="#a65042"/><stop offset="1" stop-color="#ce7857"/>
  </linearGradient>
  <linearGradient id="sleeve" x1=".25" y1="1" x2=".74" y2="0">
    <stop stop-color="#683a3e"/><stop offset=".47" stop-color="#a45445"/><stop offset="1" stop-color="#ce7b5c"/>
  </linearGradient>
  <linearGradient id="skin" x1=".12" y1=".73" x2=".95" y2=".28">
    <stop stop-color="#a66c64"/><stop offset=".49" stop-color="#d89c7e"/><stop offset="1" stop-color="#f2bd99"/>
  </linearGradient>
  <linearGradient id="hair" x1=".13" y1=".78" x2=".9" y2=".05">
    <stop stop-color="#242b3d"/><stop offset=".56" stop-color="#363241"/><stop offset="1" stop-color="#5a4951"/>
  </linearGradient>
  <linearGradient id="scarf" x1=".1" y1=".85" x2=".9" y2=".22">
    <stop stop-color="#244453"/><stop offset=".53" stop-color="#345a62"/><stop offset="1" stop-color="#6e8f88"/>
  </linearGradient>
  <radialGradient id="breath" cx=".59" cy=".55" r=".55">
    <stop stop-color="#f8eee0"/><stop offset="1" stop-color="#d8e6e2" stop-opacity="0"/>
  </radialGradient>
  <pattern id="woolgrain" width="17" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(-13)">
    <path d="M1 3l2 .7m5 5 3 1m5-7 1 1m-13 9 2 .3" stroke="#f4bd96" opacity=".24" stroke-width=".75"/>
    <path d="M3 7l2 1m6-5 3 .6m-2 8 2 1" stroke="#472d39" opacity=".26" stroke-width=".8"/>
  </pattern>
`;

const coat = 'M143 455Q146 414 159 358L178 270Q183 245 206 231Q220 225 238 218L277 210Q296 216 300 237Q304 256 298 282Q310 333 313 370L322 449Z';
const cheek = 'M271 134Q294 117 318 127Q332 132 333 147L334 158Q335 167 344 173Q348 178 341 181L335 182Q336 185 338 189L335 192Q338 197 332 201Q326 207 316 209Q302 208 285 196L271 185Q255 173 258 154Z';

function button(x,y) {
  return `<g transform="translate(${x} ${y})">
    <circle r="4.65" fill="#573e3b" stroke="#4b3036" stroke-width="1.15"/>
    <path d="M-3.1-1.6a3.6 3.6 0 0 1 5-1.2m-2.7 2h1m0 1h1" fill="none" stroke="#eaad7e" opacity=".62" stroke-width="1"/>
  </g>`;
}

export function body({lean=0, drop=0, bodyAngle=0}={}) {
  return `
  <g transform="translate(${lean} ${drop}) rotate(${bodyAngle} 225 421)" stroke-linejoin="round">
    <path d="M175 270Q156 282 148 327L153 394 174 420 203 396 191 331 214 270Z" fill="#6d3d3b" stroke="#442e39" stroke-width="2.6"/>
    <path d="M151 344q5 14 17 20m-16-10q4 17 19 24" fill="none" stroke="#ad604e" stroke-width="1.5" opacity=".75"/>
    <path d="${coat}" fill="url(#wool)" stroke="#4b3039" stroke-width="2.65"/>
    <path d="M178 270Q181 247 206 233l20-9q-23 27-26 64l-16 72-9 85-30 4 14-91Z" fill="#774143" opacity=".69"/>
    <path d="M208 284q9 31-4 60l-6-44Zm-25 112q30-15 52-49-2 28-43 62Zm84-96q-13 54-3 116l5-42 9-51Z" fill="#6d3a3b" opacity=".62"/>
    <path d="M295 274q0 52 16 114l2 50h-16q-2-42-10-66-7-32-3-50Z" fill="#da8259" opacity=".53"/>
    <path d="${coat}" fill="url(#woolgrain)"/>
    <path d="M146 441q9-51 26-107l12-64q8-26 28-31m-24 151q6-23 6-37m-13 53 24-17" fill="none" stroke="#db8464" stroke-width="1.45" opacity=".62"/>
    <path d="M245 221q-13 10-20 27l43 28 8-46Z" fill="#96483e" stroke="#60363b" stroke-width="1.5"/>
    <path d="M280 222q15 15 16 35l-25 23-5 165" fill="none" stroke="#5b353b" stroke-width="2.25"/>
    <path d="M272 284l-4 157m-40-194 35 25m-27 56-23 19-4 23" fill="none" stroke="#e39369" stroke-width="1.1" stroke-dasharray="2.5 2.4" opacity=".72"/>
    <path d="M209 348q13-7 28-22l4 4q-12 16-28 25l-4 14-4-3Z" fill="#82443e" stroke="#60353a" stroke-width="1.45"/>
    ${button(280,300)}${button(277,345)}${button(275,391)}
  </g>`;
}

export function head({headX=0, headY=0, tilt=0, gaze=0, blink=0, strain=0, smile=0}={}) {
  const eyeHeight = 5.2 * (1-blink*.96) - strain*.8*(1-blink);
  const eyeBottom = 2.8 * (1-blink*.96);
  return `
  <g transform="translate(${headX} ${headY}) rotate(${tilt} 280 201)" stroke-linejoin="round">
    <path d="M267 172q13 4 46 21l-10 14q-4 12 1 20-31 13-65-5 18-13 20-39Z" fill="#aa7064" stroke="#543942" stroke-width="2"/>
    <path d="M274 188q17 14 34 15l-6 7q-20-4-21-9l-8 22-12-5Z" fill="#794f53" opacity=".68"/>
    <path d="${cheek}" fill="url(#skin)" stroke="#563d47" stroke-width="2.05"/>
    <path d="M264 154q11-12 27-14l-2 17 10 5q-7 8-4 20 2 11 17 24-16-2-30-13l-12-11Z" fill="#b5796d" opacity=".57"/>
    <path d="M272 177q15-9 35 0 6 3 9 10-13 8-32-1Z" fill="#cf7f70" opacity=".4"/>
    <path d="M319 131q10 6 12 17l-2 11 9 10 4 5m-8 24q-6 7-16 8" stroke="#f9cdae" stroke-width="1.2" opacity=".76" fill="none" stroke-linecap="round"/>
    <path d="M334 180q2-3 5-2" stroke="#975f57" stroke-width="1.25" fill="none" stroke-linecap="round"/>
    <path d="M309 ${154-strain*1.1+smile*.6}q7 ${-5+strain*4} 17 ${-1+strain*1.2}" fill="none" stroke="#634249" stroke-width="2.35" stroke-linecap="round"/>
    <clipPath id="eye"><path d="M308 164Q316 ${164-eyeHeight*1.7} 328 162.8Q320 ${164+eyeBottom*2} 308 164Z"/></clipPath>
    <path d="M308 164Q316 ${164-eyeHeight*1.7} 328 162.8Q320 ${164+eyeBottom*2} 308 164Z" fill="#fff0cd"/>
    <g clip-path="url(#eye)">
      <ellipse cx="${321.8+1.6*Math.abs(gaze)}" cy="${163.2+gaze*2.35}" rx="3.55" ry="4.2" fill="#53676a"/>
      <ellipse cx="${322.5+1.6*Math.abs(gaze)}" cy="${163.2+gaze*2.35}" rx="1.95" ry="2.65" fill="#303744"/>
      <circle cx="${322.1+1.6*Math.abs(gaze)}" cy="${161.95+gaze*2.35}" r=".85" fill="#fff2d6"/>
    </g>
    <path d="M307.8 164Q316 ${164-eyeHeight*1.7} 328.5 162.8" fill="none" stroke="#553944" stroke-width="1.35" stroke-linecap="round"/>
    <path d="M309 170q6 2 10 .8m-11 5h.2m4 .7h.2m4.5 .4h.15" stroke="#a56c61" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".68"/>
    <path d="M${326-smile*4.5} ${188-smile*3}Q${331-smile*3} ${190+strain*1.6+smile*2} 336 ${189-strain*1.0}" fill="none" stroke="#70454c" stroke-width="1.65" stroke-linecap="round"/>
    <path d="M327 194q3 1 6-1" fill="none" stroke="#f8c5a1" stroke-width="1.15" stroke-linecap="round" opacity="${.51+smile*.39}"/>
    <path d="M${323-smile*3} ${184-smile*.7}q-3 1-3 4" fill="none" stroke="#af7466" stroke-width="1.1" stroke-linecap="round" opacity="${smile*.75}"/>
    <path d="M270 187q-22 8-36-14-12-5-14-17-2-10 3-17-7-11-2-22 6-14 23-12 6-13 20-12 8-6 20-1 16-4 29 6 16 2 22 17 5 14-1 23-5-10-15-10-2 14-17 18-9 5-11 15l-5 6-4-8q-8 7-7 17l-3 14Z" fill="url(#hair)" stroke="#303040" stroke-width="2.2"/>
    <path d="M238 173q7 13 24 11l10-17m-36-21q-10-7-7-18 2-10 14-11m-2 23q-6-16 13-20 20-5 23-19m-24 46q3-13 19-15 21-4 29-20m-36 37q8-7 24-9 16-4 21-15m-4-20q13 2 19 14m-74-11q6-9 18-9" fill="none" stroke="#79626a" stroke-width="1.55" stroke-linecap="round" opacity=".60"/>
    <path d="M230 116q6-8 15-7 6-14 20-13 10-6 20-1 17-3 28 6 13 2 19 15m-99 52q5 11 13 12" fill="none" stroke="#9e7c77" stroke-width="1.45" stroke-linecap="round" opacity=".66"/>
    <path d="M289 170q-4-10-12-8-7 4-2 14 4 7 11 6" fill="url(#skin)" stroke="#744d54" stroke-width="1.45"/>
    <path d="M287 170q-4-7-8-4-2 3 1 8m4-3q-2 1 0 5" fill="none" stroke="#a2635e" stroke-width="1.45" stroke-linecap="round"/>
    <path d="M276 178q2 3 6 4" stroke="#f6b798" stroke-width="1" fill="none" stroke-linecap="round"/>
    <path d="M221 148q-7-2-8-9m4 10q-5 1-8-1m36-44q-10-4-15-1m45-10q-1-8-7-10" fill="none" stroke="#534750" stroke-width="1.2" stroke-linecap="round"/>
  </g>`;
}

export function scarf({lean=0, drop=0, bodyAngle=0}={}) {
  return `<g transform="translate(${lean} ${drop}) rotate(${bodyAngle} 225 421)" stroke-linejoin="round">
    <path d="M264 202q-6 6-24 12-6 8 0 21l22 10 24-6 21-13q5-7 1-15l-6-7q-4 9-20 10Z" fill="url(#scarf)" stroke="#33444b" stroke-width="2.2"/>
    <path d="M243 214q3 11 24 13 22 4 38-9m-64 4q7 9 24 12 16 3 34-6m-47-17q11 6 26 6m5 23q12-4 19-11" fill="none" stroke="#aec0a6" stroke-width="1.25" opacity=".62"/>
    <path d="M265 228q-2 18-12 27l-14 13 23 14 12-20q7-15 6-29-5-4-15-5Z" fill="url(#scarf)" stroke="#33464e" stroke-width="1.7"/>
    <path d="M264 238q-4 15-18 30m24-34q-3 18-20 37m27-36q-2 21-20 40" fill="none" stroke="#a6bba3" stroke-width="1" opacity=".52"/>
    <path d="M242 269l-4 6m9-3-3 6m7-3-3 6m8-3-2 6m7-4-2 6" fill="none" stroke="#689087" stroke-width="1.6" stroke-linecap="round"/>
  </g>`;
}

export function offsetPoint(point, x, y, angle) {
  return {
    x: point.x + x*Math.cos(angle) - y*Math.sin(angle),
    y: point.y + x*Math.sin(angle) + y*Math.cos(angle),
  };
}

const p = ({x,y}) => `${x.toFixed(2)} ${y.toFixed(2)}`;

function between(a,b,u) {
  return {x:a.x+(b.x-a.x)*u, y:a.y+(b.y-a.y)*u};
}

function normal(a, b) {
  const distance = Math.hypot(b.x-a.x,b.y-a.y) || 1;
  return {x:(a.y-b.y)/distance, y:(b.x-a.x)/distance};
}

function across(center, direction, width) {
  return { x: center.x + direction.x * width, y: center.y + direction.y * width };
}

export function arm({shoulder, elbow, grip, palmAngle}) {
  const wrist = offsetPoint(grip,-15,6,palmAngle);
  const upper = normal(shoulder,elbow);
  const lower = normal(elbow,wrist);
  const bend = normal(shoulder,wrist);
  const a = across(shoulder,upper,-21), b = across(elbow,bend,-18), c = across(wrist,lower,-10);
  const d = across(wrist,lower,10), e = across(elbow,bend,19), f = across(shoulder,upper,22);
  const shoulderBack = across(shoulder, normal(f,a), -22);
  const top = `M${p(a)} Q${p(between(a,b,.4))} ${p(between(a,b,.88))} Q${p(b)} ${p(between(b,c,.14))} Q${p(between(b,c,.54))} ${p(c)}`;
  const bottom = `Q${p(between(d,e,.55))} ${p(between(d,e,.88))} Q${p(e)} ${p(between(e,f,.15))} Q${p(between(e,f,.7))} ${p(f)}`;
  const outline = `${top} L${p(d)} ${bottom} Q${p(shoulderBack)} ${p(a)}Z`;
  const cuff = { x: wrist.x + lower.y * -12, y: wrist.y + lower.x * 12 };
  const near = across(cuff,lower,-11), far = across(cuff,lower,11);
  return `<g stroke-linejoin="round">
    <path d="${outline}" fill="url(#sleeve)" stroke="#503039" stroke-width="2.2"/>
    <path d="M${p(d)} ${bottom} Q${p(across(shoulder,upper,17))} ${p(across(elbow,bend,9))} Q${p(across(elbow,bend,6))} ${p(across(wrist,lower,5))}Z" fill="#6c3b3e" opacity=".54"/>
    <path d="${outline}" fill="url(#woolgrain)"/>
    <path d="M${p(across(shoulder,upper,-17))} Q${p(across(shoulder,upper,-18))} ${p(across(elbow,bend,-14))} Q${p(across(elbow,lower,-11))} ${p(near)}" fill="none" stroke="#e3a276" stroke-width="1.3" opacity=".72"/>
    <path d="M${p(across(elbow,bend,-11))} Q${p(across(elbow,bend,-3))} ${p(across(elbow,bend,6))}" fill="none" stroke="#723d3c" stroke-width="1.35" opacity=".75"/>
    <path d="M${p(near)}L${p(c)} ${p(d)} ${p(far)}Z" fill="#85483e" stroke="#603639" stroke-width="1.65"/>
    <path d="M${p(near)}L${p(far)}" stroke="#db9168" stroke-width="1" stroke-dasharray="2 2"/>
    <path d="M${p(across(cuff,lower,5))}L${p(across(wrist,lower,5))}" stroke="#c77c59" stroke-width="1.45" opacity=".65"/>
  </g>`;
}

export function hand({grip, palmAngle, closure, spread}, fingers=false) {
  const angle = palmAngle * 180/Math.PI;
  const transform = `translate(${grip.x} ${grip.y}) rotate(${angle})`;
  if (fingers) {
    if (closure === 0) return '';
    return `<g transform="${transform}" stroke-linejoin="round">
      <path d="M-12 4q0-5 4-7Q-8-8-3-7Q-1-10 3-8Q7-9 9-6Q14-7 15-2Q15 3 11 7Q5 13-5 12q-7-1-7-8Z" fill="url(#skin)" stroke="#795253" stroke-width="1.45"/>
      <path d="M-3-6q1 3-1 8m7-8q2 3-1 8m7-6q1 3-1 7m5-4q0 3-2 5" fill="none" stroke="#995e57" stroke-width="1.15" stroke-linecap="round"/>
      <path d="M-10 10q-4-5 0-9l5-3q3-1 4 1t-2 4l-3 2-1 4" fill="#e6a988" stroke="#936256" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M-5-5h1m4-1h1.7m5 0 .9 1m4 0 1 1" fill="none" stroke="#ffdab0" stroke-width=".9" stroke-linecap="round"/>
    </g>`;
  }
  if (closure) {
    return `<path transform="${transform}" d="M-20 0q5-3 9-6l4-3q6-3 12 0l6 4q4 5 0 11Q4 14-7 13l-8-3-5 1Z" fill="url(#skin)" stroke="#795253" stroke-width="1.5" stroke-linejoin="round"/>`;
  }
  const loose = spread;
  return `<g transform="${transform}" stroke-linejoin="round">
    <path d="M-19-2Q-14-5-10-7L-6 ${-14-5*loose}Q-4 ${-18-6*loose} 0 ${-15-7*loose}Q2 ${-13-7*loose} 0 ${-10-4*loose}L-1 -7Q3 ${-8-6*loose} 9 ${-8-7*loose}Q14 ${-8-7*loose} 14 ${-4-7*loose}Q13 ${-1-6*loose} 7 ${-1-5*loose}L3 -1Q13 ${-2-3*loose} 15 ${1-2*loose}Q15 ${5-2*loose} 9 ${6-2*loose}Q13 7 10 10Q4 13-4 13Q-10 14-14 11L-20 12Z" fill="url(#skin)" stroke="#795253" stroke-width="1.5"/>
    <path d="M-14 7q8 6 16 2m-12-9q3-3 7-3m-2-9 2-4" fill="none" stroke="#ad7164" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>
    <path d="M-7-12l3-6m3 9 10 ${-1-4*loose}" fill="none" stroke="#fad1a7" stroke-width="1" stroke-linecap="round" opacity=".7"/>
  </g>`;
}
