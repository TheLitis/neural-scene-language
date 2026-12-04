export const defs = `
  <linearGradient id="wool" x1=".16" y1=".89" x2=".8" y2=".04">
    <stop stop-color="#603342"/><stop offset=".48" stop-color="#a74d3e"/><stop offset="1" stop-color="#d07a51"/>
  </linearGradient>
  <linearGradient id="sleeve" x1=".25" y1="1" x2=".74" y2="0">
    <stop stop-color="#713845"/><stop offset=".54" stop-color="#aa503e"/><stop offset="1" stop-color="#db8a5e"/>
  </linearGradient>
  <linearGradient id="skin" x1=".12" y1=".73" x2=".95" y2=".28">
    <stop stop-color="#9f6264"/><stop offset=".54" stop-color="#e0a382"/><stop offset="1" stop-color="#ffd3a6"/>
  </linearGradient>
  <linearGradient id="hair" x1=".13" y1=".78" x2=".9" y2=".05">
    <stop stop-color="#202535"/><stop offset=".57" stop-color="#323142"/><stop offset="1" stop-color="#624e52"/>
  </linearGradient>
  <linearGradient id="scarf" x1=".1" y1=".85" x2=".9" y2=".22">
    <stop stop-color="#244453"/><stop offset=".53" stop-color="#345a62"/><stop offset="1" stop-color="#6e8f88"/>
  </linearGradient>
  <radialGradient id="breath" cx=".59" cy=".55" r=".55">
    <stop stop-color="#f8eee0"/><stop offset="1" stop-color="#d8e6e2" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="trousers" x2=".86" y2=".75">
    <stop stop-color="#222939"/><stop offset=".61" stop-color="#374454"/><stop offset="1" stop-color="#647077"/>
  </linearGradient>
  <linearGradient id="boot" x2=".22" y2="1">
    <stop stop-color="#55474a"/><stop offset=".42" stop-color="#745549"/><stop offset="1" stop-color="#2a2934"/>
  </linearGradient>
  <pattern id="woolgrain" width="17" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(-23)">
    <path d="M1 3q2 1 4 0m3 5q2 1 5 0m1-7h2M1 12h3" stroke="#f4bd96" opacity=".22" stroke-width=".75"/>
    <path d="M3 7h3m4-5h4m-3 9h3" stroke="#472d39" opacity=".22" stroke-width=".8"/>
  </pattern>
`;

const cheek = 'M271 134Q294 117 318 127Q332 132 333 147L334 158Q335 167 344 173Q348 178 341 181L335 182Q336 185 338 189L335 192Q338 197 332 201Q326 207 316 209Q302 208 285 196L271 185Q255 173 258 154Z';

export function legs({ hips, reach, load, rebound }) {
  const boots = [
    {x: 173, y: 440, toe: 213, knee: 8, color: '#283140'},
    {x: 273, y: 442, toe: 320, knee: 10, color: 'url(#trousers)'},
  ];
  return `<g stroke-linejoin="round">
    <ellipse cx="237" cy="465" rx="114" ry="11" fill="#121e2c" opacity=".48"/>
    <path d="M145 463q25-7 66-3m40 5q29-8 71-2" stroke="#101c29" stroke-width="5" stroke-linecap="round" opacity=".67"/>
    ${boots.map(({x,y,toe,knee,color}, side) => {
      const hip = hips[side];
      const bend = (x + hip.x)*.5 + knee + reach*(side ? 9 : 5) + load*(side ? 33 : 25);
      const height = (hip.y+y)*.5 - 2 + load*2 - rebound*2;
      return `<path d="M${hip.x-23} ${hip.y-8}Q${bend-36} ${height-7} ${bend-19} ${height+9}
        Q${x-12} ${y-22} ${x-14} ${y+6}L${x+16} ${y+6}Q${x+19} ${y-13} ${bend+13} ${height+13}
        Q${bend+29} ${height-5} ${hip.x+22} ${hip.y-9}Z" fill="${color}" stroke="#262633" stroke-width="2.4"/>
      <path d="M${bend-13} ${height+10}q12 4 22-2m${x-bend+11} ${y-height-25}l15 3" fill="none" stroke="#91a2a3" stroke-width="1.5" opacity=".34" stroke-linecap="round"/>
      <path d="M${x-16} ${y-5}q16 4 32-1l6 13q1 3 11 3 ${toe-x-28} 2 ${toe-x-27} 9l-2 4h-${toe-x+14}q-4-3-3-10Z" fill="url(#boot)" stroke="#262533" stroke-width="2.2"/>
      <path d="M${x-14} ${y+22}H${toe-2}m${x+5-toe} -23 20-1m-15 7 11 1m-8 4 12 1" fill="none" stroke="#bd8c68" stroke-width="1.4" opacity=".60" stroke-linecap="round"/>`;
    }).join('')}
  </g>`;
}

function button(x,y) {
  return `<g transform="translate(${x} ${y})">
    <circle r="4.65" fill="#573e3b" stroke="#4b3036" stroke-width="1.15"/>
    <path d="M-3.1-1.6a3.6 3.6 0 0 1 5-1.2m-2.7 2h1m0 1h1" fill="none" stroke="#eaad7e" opacity=".62" stroke-width="1"/>
  </g>`;
}

export function body({lean, drop, bodyAngle, reach, load}) {
  const hem = 388 - load*8;
  const flare = 8*reach + 16*load;
  const coat = `M${164-flare} ${hem-7}Q153 353 172 303L178 270Q183 245 206 231Q220 225 238 218L277 210Q296 216 300 237Q304 256 298 282Q298 323 ${309+flare*.45} ${hem-5}Q240 ${hem+20} ${164-flare} ${hem-7}Z`;
  return `
  <g transform="translate(${lean} ${drop}) rotate(${bodyAngle} 235 350)" stroke-linejoin="round">
    <g transform="rotate(${-reach*8-load*17} 187 268)">
      <path d="M149 343q-6 10-3 20l5 8q5 4 13-1l5-12-5-17Z" fill="url(#skin)" stroke="#603e47" stroke-width="1.6"/>
      <path d="M195 255Q173 253 160 281Q146 303 143 345q7 11 25 6l12-40 29-34Z" fill="#783d3d" stroke="#4d3040" stroke-width="2.3"/>
      <path d="M147 340q9 5 21 3m-6-44q5-18 17-28" fill="none" stroke="#cb795c" stroke-width="1.35" opacity=".66"/>
    </g>
    <path d="${coat}" fill="url(#wool)" stroke="#4b3039" stroke-width="2.65"/>
    <path d="M178 270Q181 247 206 233l20-9q-23 27-26 64l-15 52-5 ${hem-340}q-12-2 ${-16-flare} -8-2-26 8-78Z" fill="#77404a" opacity=".74"/>
    <path d="M208 284q9 31-4 60l-6-44Zm-24 91q27-12 44-34-4 22-36 37Zm81-67q-11 38-3 80l11-65Z" fill="#69343f" opacity=".62"/>
    <path d="M294 279q1 44 ${12+flare*.44} ${hem-287}l-15 4q-16-51-13-83Z" fill="#ef9964" opacity=".40"/>
    <path d="${coat}" fill="url(#woolgrain)"/>
    <path d="M${168-flare} ${hem-12}q61 25 ${133+flare*1.35} 3M175 317l9-47q8-26 28-31m-22 136q6-17 6-30" fill="none" stroke="#ec9a71" stroke-width="1.45" opacity=".66"/>
    <path d="M245 221q-13 10-20 27l43 28 8-46Z" fill="#96483e" stroke="#60363b" stroke-width="1.5"/>
    <path d="M280 222q15 15 16 35l-25 23-5 ${hem-274}" fill="none" stroke="#5b353b" stroke-width="2.25"/>
    <path d="M275 284l-4 ${hem-281}M228 247l35 25M235 328l-22 20-4 19" fill="none" stroke="#ef9e75" stroke-width="1.1" stroke-dasharray="2.5 2.4" opacity=".70"/>
    <path d="M209 348q13-7 28-22l4 4q-12 16-28 25l-4 14-4-3Z" fill="#82443e" stroke="#60353a" stroke-width="1.45"/>
    ${button(280,301)}${button(278,338)}${button(276,372)}
  </g>`;
}

export function head({headX, headY, tilt, gaze, blink, strain, worry, smile}) {
  const eyeHeight = (6.2 + worry*1.6 - strain*3.1 - smile*.85) * (1-blink);
  const eyeBottom = (3.4 - smile*2.7 - strain*.85) * (1-blink);
  const innerEye = 164 - smile*2 - strain*.85 - blink*.8;
  const eye = `M303 ${innerEye}Q313 ${162-eyeHeight*1.9} 327 161.5Q316 ${innerEye+eyeBottom*2.5} 303 ${innerEye}Z`;
  const irisX = 319.9 + gaze*2.5;
  const irisY = 162 + gaze*3.1 - smile*1.45;
  const mouthX = 322-smile*4.6;
  const mouthY = 188.4-smile*4.2 + worry*1.2;
  const lipY = 191.5+strain*1.6-smile*.3;
  const mouth = `M${mouthX} ${mouthY}Q${328-smile*2} ${lipY} 335.7 188.9`;
  return `
  <g transform="translate(${headX} ${headY}) rotate(${tilt} 280 201)" stroke-linejoin="round">
    <path d="M267 172q13 4 46 21l-10 14q-4 12 1 20-31 13-65-5 18-13 20-39Z" fill="#aa7064" stroke="#543942" stroke-width="2"/>
    <path d="M274 188q17 14 34 15l-6 7q-20-4-21-9l-8 22-12-5Z" fill="#794f53" opacity=".68"/>
    <path d="${cheek}" fill="url(#skin)" stroke="#563d47" stroke-width="2.05"/>
    <path d="M264 154q11-12 30-16l-3 17q-13 7-4 18 2 7 11 9-4 14 14 24-16-2-30-13l-12-11Z" fill="#a96c6c" opacity=".55"/>
    <path d="M291 177q11-9 24-4 4 1 4 6-7 8-21 6Z" fill="#d47c6d" opacity="${.43+smile*.28}"/>
    <path d="M298 173q9-4 17-2m16-5 8 7m-6 26q-6 6-15 7" stroke="#ffe0b6" stroke-width="1.65" opacity="${.69+smile*.22}" fill="none" stroke-linecap="round"/>
    <path d="M330 181q5-4 9-3" stroke="#975f57" stroke-width="1.55" fill="none" stroke-linecap="round"/>
    <path d="M302 ${153-worry*4.8+strain*1.5-smile*.8}Q312 ${147-worry*6.5+strain*1.7-smile*1.4} 325 ${150-worry*1.6+strain*5.5}q-11 ${-1+smile*.4-strain*2.2} -21 5Z" fill="#65414a"/>
    <clipPath id="eye"><path d="${eye}"/></clipPath>
    <path d="${eye}" fill="#f3e5d3"/>
    <g clip-path="url(#eye)">
      <path d="M300 155h30v7q-14-2-30 4Z" fill="#ba9690" opacity=".52"/>
      <ellipse cx="${irisX}" cy="${irisY}" rx="4.25" ry="4.9" fill="#547272"/>
      <ellipse cx="${irisX+.7}" cy="${irisY-.2}" rx="2.35" ry="3.3" fill="#292735"/>
      <circle cx="${irisX-.6}" cy="${irisY-1.6}" r="1.18" fill="#fff7de"/>
    </g>
    <path d="M303 ${innerEye}Q313 ${162-eyeHeight*1.9} 327.5 161.5" fill="none" stroke="#51313f" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M304 ${169-smile*2.1}q7 2 12 .2m-11 6h.25m4 .45h.25m4.5-.45h.25" stroke="#a56b63" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".73"/>
    <path d="${mouth}Q329 ${192.1+strain*4.6} ${mouthX} ${mouthY}Z" fill="#834855" opacity="${.16+strain*.84}"/>
    <path d="${mouth}" fill="none" stroke="#723d48" stroke-width="${1.68+smile*.29}" stroke-linecap="round"/>
    <path d="M${326-smile*1.9} ${194.4+strain*1.4}q4 .7 7-1.4" fill="none" stroke="#ffe0ba" stroke-width="1.45" stroke-linecap="round" opacity="${.46+smile*.45}"/>
    <path d="M${mouthX+1} ${mouthY-3.7}q-4 1-3 4.2" fill="none" stroke="#ab645f" stroke-width="1.2" stroke-linecap="round" opacity="${smile*.78}"/>
    <path d="M270 187q-22 8-36-14-12-5-14-17-2-10 3-17-7-11-2-22 6-14 23-12 6-13 20-12 8-6 20-1 16-4 29 6 16 2 22 17 5 14-1 23-5-10-15-10-2 14-17 18-9 5-11 15l-5 6-4-8q-8 7-7 17l-3 14Z" fill="url(#hair)" stroke="#303040" stroke-width="2.2"/>
    <path d="M231 147q-13-24 14-34 7-18 32-15-6 15-25 21-20 6-21 28Zm34 0q1-8 18-13 19-6 29-23-2 23-20 28-14 2-27 8Zm29-50q24-2 39 22-18-14-39-22Z" fill="#9a7270" opacity=".30"/>
    <path d="M238 173q7 12 20 11m-20-45q-4-13 13-20 19-6 24-16m-22 44q4-11 19-15 22-6 29-19m-30 33q8-5 19-7 14-4 19-14" fill="none" stroke="#907078" stroke-width="1.35" stroke-linecap="round" opacity=".57"/>
    <path d="M231 116q6-8 14-7 6-12 19-13m34 0q9 1 16 6 14 2 19 16" fill="none" stroke="#ba8d7e" stroke-width="1.45" stroke-linecap="round" opacity=".68"/>
    <path d="M289 170q-4-10-12-8-7 4-2 14 4 7 11 6" fill="url(#skin)" stroke="#744d54" stroke-width="1.45"/>
    <path d="M287 170q-4-7-8-4-2 3 1 8m4-3q-2 1 0 5" fill="none" stroke="#a2635e" stroke-width="1.45" stroke-linecap="round"/>
    <path d="M276 178q2 3 6 4" stroke="#f6b798" stroke-width="1" fill="none" stroke-linecap="round"/>
    <path d="M221 148q-7-2-8-9m4 10q-5 1-8-1m36-44q-10-4-15-1m45-10q-1-8-7-10" fill="none" stroke="#534750" stroke-width="1.2" stroke-linecap="round"/>
  </g>`;
}

export function scarf({lean, drop, bodyAngle, reach, load, rebound}) {
  return `<g transform="translate(${lean} ${drop}) rotate(${bodyAngle} 235 350)" stroke-linejoin="round">
    <path d="M264 202q-6 6-24 12-6 8 0 21l22 10 24-6 21-13q5-7 1-15l-6-7q-4 9-20 10Z" fill="url(#scarf)" stroke="#33444b" stroke-width="2.2"/>
    <path d="M243 214q3 11 24 13 22 4 38-9m-64 4q7 9 24 12 16 3 34-6m-47-17q11 6 26 6m5 23q12-4 19-11" fill="none" stroke="#aec0a6" stroke-width="1.25" opacity=".62"/>
    <g transform="rotate(${reach*14-load*27+rebound*17} 269 233)">
    <path d="M265 228q-2 18-12 27l-14 13 23 14 12-20q7-15 6-29-5-4-15-5Z" fill="url(#scarf)" stroke="#33464e" stroke-width="1.7"/>
    <path d="M264 238q-4 15-18 30m24-34q-3 18-20 37m27-36q-2 21-20 40" fill="none" stroke="#a6bba3" stroke-width="1" opacity=".52"/>
    <path d="M242 269l-4 6m9-3-3 6m7-3-3 6m8-3-2 6m7-4-2 6" fill="none" stroke="#689087" stroke-width="1.6" stroke-linecap="round"/>
    </g>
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

export function hand({grip, palmAngle, closure, curl, spread}, fingers=false) {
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
  const loose = spread*(1-curl);
  return `<g transform="${transform}" stroke-linejoin="round">
    <path d="M-19-2Q-14-5-10-7L-6 ${-14-5*loose}Q-4 ${-18-6*loose} 0 ${-15-7*loose}Q2 ${-13-7*loose} 0 ${-10-4*loose}L-1 -7Q3 ${-8-6*loose} 9 ${-8-7*loose}Q14 ${-8-7*loose} 14 ${-4-7*loose}Q13 ${-1-6*loose} 7 ${-1-5*loose}L3 -1Q13 ${-2-3*loose} 15 ${1-2*loose}Q15 ${5-2*loose} 9 ${6-2*loose}Q13 7 10 10Q4 13-4 13Q-10 14-14 11L-20 12Z" fill="url(#skin)" stroke="#795253" stroke-width="1.5"/>
    <path d="M-14 7q8 6 16 2m-12-9q3-3 7-3m-2-9 2-4" fill="none" stroke="#ad7164" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>
    <path d="M-7-12l3-6m3 9 10 ${-1-4*loose}" fill="none" stroke="#fad1a7" stroke-width="1" stroke-linecap="round" opacity=".7"/>
  </g>`;
}
