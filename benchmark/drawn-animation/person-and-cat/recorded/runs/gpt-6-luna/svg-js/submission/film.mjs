const W = 960, H = 540;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, u) => a + (b - a) * u;
const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const smooth = (t, a, b) => ease((t - a) / (b - a));
const n = v => Number(v).toFixed(1);
const path = (d, fill, stroke = '#342d35', sw = 3, more = '') => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const ellipse = (x,y,rx,ry,fill,more='') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;

function renderFrame(t) {
  t = clamp(Number(t) || 0, 0, 6);
  const crouch = smooth(t, 1.48, 2.45);
  const crouchAmt = crouch;
  const contact = smooth(t, 3.27, 3.68);
  const stroke = smooth(t, 3.83, 4.12) * (1 - smooth(t, 4.32, 4.5));
  const settle = smooth(t, 4.8, 5.35);
  const adult = {
    hx: mix(338, 360, crouchAmt), hy: mix(180, 239, crouchAmt),
    sx: mix(340, 363, crouchAmt), sy: mix(224, 283, crouchAmt),
    hipx: mix(350, 373, crouchAmt), hipy: mix(331, 350, crouchAmt),
    elbowx: mix(362, 418, crouchAmt), elbowy: mix(279, 315, crouchAmt),
    wristx: mix(355, 485, crouchAmt), wristy: mix(329, 357, crouchAmt),
    leftElbowX: mix(315, 333, crouchAmt), leftElbowY: mix(280, 318, crouchAmt),
    leftWristX: mix(312, 352, crouchAmt), leftWristY: mix(321, 344, crouchAmt)
  };
  const offer = smooth(t, 2.45, 2.9);
  adult.wristx = mix(adult.wristx, 485, offer);
  adult.wristy = mix(adult.wristy, 357, offer);
  adult.wristx += 5 * stroke;
  adult.wristy -= 3 * stroke;
  const catProgress = smooth(t, 1.45, 3.05);
  const catX = mix(622, 557, catProgress) + (t > 3.3 ? mix(0, -18, contact) : 0);
  const step = (t > 1.45 && t < 3.24) ? Math.sin((t - 1.48) * 9.2) : 0;
  const bob = Math.abs(step) * (t > 1.45 && t < 3.24 ? 2.8 : 0);
  const tailCurl = settle * 1;

  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540"><defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#354454"/><stop offset="1" stop-color="#65717a"/></linearGradient>
    <linearGradient id="glass" x2="0" y2="1"><stop stop-color="#f8cf82"/><stop offset="1" stop-color="#bb755c"/></linearGradient>
    <linearGradient id="street" x2="0" y2="1"><stop stop-color="#39434d"/><stop offset="1" stop-color="#222c38"/></linearGradient>
    <radialGradient id="glow"><stop stop-color="#ffd88d" stop-opacity=".48"/><stop offset="1" stop-color="#ffd88d" stop-opacity="0"/></radialGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="13"/></filter>
    <pattern id="brick" width="94" height="42" patternUnits="userSpaceOnUse"><path d="M0 1H94M47 1V21M0 21H94M20 21V42" fill="none" stroke="#77605c" stroke-opacity=".18" stroke-width="2"/></pattern>
  </defs>`;
  // Rain-darkened shopfront and the warm rectangle of the window.
  s += `<rect width="960" height="430" fill="url(#sky)"/><rect x="0" y="0" width="960" height="430" fill="url(#brick)"/>`;
  s += `<path d="M0 86 Q180 77 342 83T670 79T960 84V106H0Z" fill="#453f49"/><path d="M0 101 Q250 91 487 101T960 96" fill="none" stroke="#8a7772" stroke-width="3" opacity=".55"/>`;
  s += `<rect x="222" y="151" width="526" height="256" rx="3" fill="#292d39" stroke="#302d37" stroke-width="8"/><rect x="238" y="165" width="494" height="228" fill="url(#glass)"/>`;
  s += `<ellipse cx="477" cy="323" rx="365" ry="246" fill="url(#glow)" opacity=".8"/>`;
  s += `<path d="M251 179H719V284Q633 298 535 282T251 294Z" fill="#f5cb83" opacity=".22"/><path d="M254 178L477 177V389H254Z" fill="#ffe3a3" opacity=".12"/>`;
  // Flower-shop silhouettes, a closed door, and loose stems in the amber interior.
  s += `<path d="M258 344H714V394H258Z" fill="#7b554e" opacity=".72"/><path d="M272 343 Q374 327 470 343T701 340" fill="none" stroke="#f1c47b" stroke-width="4" opacity=".58"/>`;
  s += `<path d="M308 342V266M365 344V245M426 344V271M583 345V254M650 345V268" fill="none" stroke="#526a58" stroke-width="5"/>`;
  const flowers = [[308,263,'#e88475'],[365,243,'#f2d18a'],[426,268,'#df8a8b'],[583,251,'#f3d291'],[650,265,'#df8880']];
  for (const [x,y,c] of flowers) {
    s += ellipse(x,y,8,6,c,`stroke="#8b5a56" stroke-width="1.5"`)+ellipse(x-7,y+3,6,5,c)+ellipse(x+7,y+3,6,5,c)+ellipse(x,y+7,6,5,c)+ellipse(x,y+1,2.5,2.5,'#8e6554');
  }
  s += `<path d="M279 335q-14-17-20-4q14 10 20 4m30-13q14-18 25-8q-8 15-25 8m35 4q-12-17-23-8q8 14 23 8M570 329q-12-18-22-8q7 15 22 8m79 4q12-19 25-9q-8 17-25 9" fill="#759078" stroke="#526a58" stroke-width="2"/>`;
  s += `<path d="M512 166V393" stroke="#584248" stroke-width="8"/><path d="M515 168V392" stroke="#f1bd76" stroke-width="2" opacity=".6"/><path d="M235 393H735" stroke="#e9bb75" stroke-width="4" opacity=".65"/>`;
  // Scalloped striped awning, with a damp rolled edge.
  s += `<path d="M190 127 Q476 102 781 126L753 202H216Z" fill="#b45e59" stroke="#3b343d" stroke-width="5"/>`;
  for (let i=0;i<8;i++) { const x=211+i*68; s += `<path d="M${x} 125 Q${x+30} 122 ${x+65} 125L${x+58} 194Q${x+32} 187 ${x+20} 197Z" fill="${i%2?'#e4ad79':'#d9876c'}" opacity=".95"/>`; }
  s += `<path d="M216 194 Q241 214 267 196 Q292 216 318 194 Q343 214 369 192 Q395 212 420 191 Q446 211 472 190 Q498 210 524 190 Q550 210 576 190 Q602 210 628 191 Q654 211 680 193 Q708 212 735 197" fill="#d68b71" stroke="#453a43" stroke-width="4"/>`;
  s += `<path d="M216 201Q477 222 753 203" fill="none" stroke="#f1bd8e" stroke-width="2" opacity=".7"/>`;
  // Hanging rain beads and glints on the façade.
  for (const [x,y,h] of [[225,206,11],[351,210,8],[489,213,13],[633,207,9],[744,211,12]]) s += `<path d="M${x} ${y}q-2 ${h} 0 ${h+5}" stroke="#b6cbd0" stroke-width="2" opacity=".6" fill="none"/>`;
  // Wet pavement, warm reflections, and puddle contours.
  s += `<path d="M0 405 Q220 395 448 409T960 401V540H0Z" fill="url(#street)"/><path d="M0 407Q240 402 480 411T960 405" fill="none" stroke="#9aa1a0" stroke-width="3" opacity=".35"/>`;
  s += `<path d="M251 412Q366 404 489 415T711 412L691 440Q563 447 460 438T269 442Z" fill="#c7826a" opacity=".23"/><path d="M276 418Q392 413 482 420M513 427Q611 430 680 422" fill="none" stroke="#edc08a" stroke-width="3" opacity=".42"/>`;
  s += `<path d="M55 466Q143 453 212 467T355 466M576 481Q696 469 809 484T936 476M56 519Q169 509 274 520M735 519Q821 507 910 517" fill="none" stroke="#8798a0" stroke-width="2" opacity=".32"/>`;
  for (const [x,y,rx] of [[160,439,36],[795,448,53],[430,495,31],[619,457,22],[334,510,48]]) s += ellipse(x,y,rx,4,'#78929b','opacity=".16"');
  // Light puddle glow behind the two figures.
  s += `<ellipse cx="491" cy="418" rx="217" ry="34" fill="#f2bd78" opacity=".13" filter="url(#soft)"/>`;

  // Adult: stable planted shoes, bent legs, layered coat, and clear shoulder-to-wrist reach.
  // Rear leg and shoe.
  s += path(`M${n(adult.hipx-5)} ${n(adult.hipy-3)} Q${n(adult.hipx-36)} ${n(adult.hipy+21)} 332 391 Q319 405 313 419 Q310 425 321 427 L350 425 Q359 422 355 415 L351 394 Q${n(mix(357,365,crouchAmt))} 372 ${n(adult.hipx+14)} ${n(adult.hipy+4)}Z`,'#47505b','#302f39',4);
  s += path('M314 416Q331 421 354 416L359 427Q340 435 309 430Z','#242b34','#302e38',3);
  // Front leg with bent knee.
  s += path(`M${n(adult.hipx+4)} ${n(adult.hipy-2)} Q${n(adult.hipx+29)} ${n(adult.hipy+26)} ${n(mix(390,405,crouchAmt))} ${n(mix(386,391,crouchAmt))} Q${n(mix(402,420,crouchAmt))} ${n(mix(410,413,crouchAmt))} ${n(mix(397,418,crouchAmt))} ${n(mix(428,425,crouchAmt))} L${n(mix(375,386,crouchAmt))} 429 Q${n(mix(367,385,crouchAmt))} ${n(mix(409,400,crouchAmt))} ${n(adult.hipx+7)} ${n(adult.hipy+4)}Z`,'#59616a','#302f39',4);
  s += path(`M${n(mix(382,393,crouchAmt))} 419Q${n(mix(404,426,crouchAmt))} 425 ${n(mix(426,438,crouchAmt))} 420L${n(mix(431,442,crouchAmt))} 428Q${n(mix(413,424,crouchAmt))} 437 ${n(mix(379,386,crouchAmt))} 431Z`,'#252b34','#302e38',3);
  // Body coat silhouette.
  s += path(`M${n(adult.sx-17)} ${n(adult.sy+5)} Q${n(adult.sx-36)} ${n(adult.sy+22)} ${n(adult.hipx-23)} ${n(adult.hipy-17)} Q${n(adult.hipx)} ${n(adult.hipy-3)} ${n(adult.hipx+28)} ${n(adult.hipy-17)} L${n(adult.sx+19)} ${n(adult.sy+15)} Q${n(adult.sx+28)} ${n(adult.sy+1)} ${n(adult.sx+17)} ${n(adult.sy-8)} Q${n(adult.sx)} ${n(adult.sy-21)} ${n(adult.sx-17)} ${n(adult.sy+5)}Z`,'#59616a','#302f39',4);
  s += path(`M${n(adult.sx+4)} ${n(adult.sy-10)} Q${n(adult.sx+18)} ${n(adult.sy+7)} ${n(adult.hipx+14)} ${n(adult.hipy-20)} L${n(adult.hipx+5)} ${n(adult.hipy-15)} Q${n(adult.sx+18)} ${n(adult.sy+5)} ${n(adult.sx-1)} ${n(adult.sy+8)}Z`,'#73777a','#47444a',2.2);
  s += path(`M${n(adult.sx-22)} ${n(adult.sy+17)} Q${n(adult.sx-3)} ${n(adult.sy+27)} ${n(adult.sx+18)} ${n(adult.sy+16)} M${n(adult.hipx-13)} ${n(adult.hipy-8)}q19 8 38 1`,'none','#a2a19a',2,'opacity=".58"');
  // Scarf and neck.
  s += path(`M${n(adult.hx-9)} ${n(adult.hy+22)}L${n(adult.hx+8)} ${n(adult.hy+20)}L${n(adult.sx+7)} ${n(adult.sy-3)}L${n(adult.sx-10)} ${n(adult.sy+3)}Z`,'#b66f61','#493842',2.5);
  s += path(`M${n(adult.hx-8)} ${n(adult.hy+25)}Q${n(adult.sx+3)} ${n(adult.sy+12)} ${n(adult.sx+15)} ${n(adult.sy+10)}L${n(adult.hipx+16)} ${n(adult.hipy-18)}L${n(adult.hipx+7)} ${n(adult.hipy-22)}Z`,'#c27d69','#493842',2.5);
  // Supporting arm rests on thigh during crouch; relaxed at side while standing.
  s += path(`M${n(adult.sx-15)} ${n(adult.sy+13)} Q${n(adult.leftElbowX-9)} ${n(adult.leftElbowY-6)} ${n(adult.leftElbowX)} ${n(adult.leftElbowY+4)} Q${n(adult.leftWristX-10)} ${n(adult.leftWristY-3)} ${n(adult.leftWristX)} ${n(adult.leftWristY)} L${n(adult.leftWristX-6)} ${n(adult.leftWristY+11)} Q${n(adult.leftElbowX-15)} ${n(adult.leftElbowY+19)} ${n(adult.leftElbowX-19)} ${n(adult.leftElbowY+11)} Q${n(adult.sx-32)} ${n(adult.sy+32)} ${n(adult.sx-15)} ${n(adult.sy+13)}Z`,'#59616a','#302f39',3.3);
  s += path(`M${n(adult.leftWristX-5)} ${n(adult.leftWristY+5)}q9 0 13 3q4 4-2 7l-10-1q-5-3-1-9Z`,'#d59b7c','#6a4a49',2);
  // Offered arm: upper sleeve, forearm, then a clearly open palm.
  s += path(`M${n(adult.sx+10)} ${n(adult.sy+7)} Q${n(adult.sx+33)} ${n(adult.sy+18)} ${n(adult.elbowx-12)} ${n(adult.elbowy-8)} Q${n(adult.elbowx)} ${n(adult.elbowy-17)} ${n(adult.elbowx+12)} ${n(adult.elbowy-3)} L${n(adult.elbowx+5)} ${n(adult.elbowy+10)} Q${n(adult.sx+31)} ${n(adult.sy+39)} ${n(adult.sx+7)} ${n(adult.sy+26)}Z`,'#687078','#302f39',3.5);
  s += path(`M${n(adult.elbowx+7)} ${n(adult.elbowy+3)} Q${n(adult.elbowx+30)} ${n(adult.elbowy+20)} ${n(adult.wristx-14)} ${n(adult.wristy-4)} Q${n(adult.wristx-6)} ${n(adult.wristy-7)} ${n(adult.wristx)} ${n(adult.wristy-4)} L${n(adult.wristx-1)} ${n(adult.wristy+7)} Q${n(adult.elbowx+25)} ${n(adult.elbowy+35)} ${n(adult.elbowx+2)} ${n(adult.elbowy+16)}Z`,'#d8a07f','#6a4a49',3);
  // Palm turned up; fingers relaxed, not a grabbing gesture.
  const palmY = adult.wristy + (t > 2.65 ? -1 : 7);
  s += path(`M${n(adult.wristx-6)} ${n(palmY)} Q${n(adult.wristx+3)} ${n(palmY-8)} ${n(adult.wristx+12)} ${n(palmY-7)} Q${n(adult.wristx+20)} ${n(palmY-7)} ${n(adult.wristx+25)} ${n(palmY-3)} Q${n(adult.wristx+31)} ${n(palmY-2)} ${n(adult.wristx+32)} ${n(palmY+2)} Q${n(adult.wristx+30)} ${n(palmY+6)} ${n(adult.wristx+24)} ${n(palmY+4)} Q${n(adult.wristx+13)} ${n(palmY+11)} ${n(adult.wristx+1)} ${n(palmY+7)}L${n(adult.wristx-7)} ${n(palmY+6)}Z`,'#e0ad88','#6a4a49',2.5);
  s += path(`M${n(adult.wristx+5)} ${n(palmY+1)}q8-4 15 0m-9 4q7-2 12 0`,'none','#a97265',1.4);
  // Head, hair, ear and attentive expression.
  const headTilt = t > 3.1 ? contact * 2 : 0;
  s += `<g transform="rotate(${n(headTilt)} ${n(adult.hx)} ${n(adult.hy)})">`;
  s += ellipse(adult.hx,adult.hy,21,28,'#e1b18d','stroke="#473b41" stroke-width="3"');
  s += path(`M${n(adult.hx-19)} ${n(adult.hy-7)} Q${n(adult.hx-27)} ${n(adult.hy-32)} ${n(adult.hx-5)} ${n(adult.hy-35)} Q${n(adult.hx+19)} ${n(adult.hy-40)} ${n(adult.hx+22)} ${n(adult.hy-15)} Q${n(adult.hx+12)} ${n(adult.hy-24)} ${n(adult.hx+1)} ${n(adult.hy-20)} Q${n(adult.hx-5)} ${n(adult.hy-7)} ${n(adult.hx-19)} ${n(adult.hy-7)}Z`,'#493e46','#332f38',3);
  s += path(`M${n(adult.hx-21)} ${n(adult.hy-10)}q-7 12-2 25m40-30q7 5 7 15`,'none','#493e46',4);
  if (t < 1.7) s += `<path d="M${n(adult.hx+6)} ${n(adult.hy+2)}q4-3 8 0" fill="none" stroke="#513c3b" stroke-width="2.2" stroke-linecap="round"/>`;
  else s += ellipse(adult.hx+10,adult.hy+2,1.8,2.3,'#493c3c');
  s += path(`M${n(adult.hx+15)} ${n(adult.hy+7)}q4 2 6 0`,'none','#9a6258',1.6);
  s += path(`M${n(adult.hx+5)} ${n(adult.hy+17)}q5 3 10-1`,'none','#a45f57',1.7);
  s += `</g>`;

  // Cat: seated wary silhouette, then four discrete traveling paws and shoulder/hip roll.
  const traveling = (t > 1.45 && t < 3.26);
  const poseLift = bob - (contact * 1.8);
  s += `<g transform="translate(${n(catX)} ${n(-poseLift)})">`;
  // Tail: initially held cautiously low, then curls into a relaxed hook.
  const tailPath = `M66 359 Q92 352 96 374 Q101 389 119 382 Q${n(139+tailCurl*2)} ${n(374-tailCurl*12)} ${n(126-tailCurl*5)} ${n(365-tailCurl*17)}`;
  s += path(tailPath,'none','#514450',10)+path(tailPath,'none','#c99a77',5);
  // Torso, with shoulder line and haunch clearly separated.
  s += path('M31 339 Q49 323 72 330 Q94 324 111 342 Q125 358 114 376 Q102 392 77 387 Q54 393 32 379 Q18 366 31 339Z','#b98565','#413943',3.5);
  s += path('M37 341Q60 328 79 337M77 383q18 4 28-8','none','#e1b693',2,'opacity=".65"');
  // Far limbs: feet settle separately against the wet pavement.
  const stride1 = traveling ? Math.max(0,step)*8 : 0;
  const stride2 = traveling ? Math.max(0,-step)*7 : 0;
  s += path(`M39 373Q32 386 ${n(31-stride1)} 398Q${n(25-stride1)} 405 ${n(18-stride1)} 404Q${n(13-stride1)} 401 ${n(17-stride1)} 396L28 375Z`,'#a97559','#413943',2.7);
  s += path(`M86 378Q93 388 ${n(91+stride2)} 399Q${n(96+stride2)} 406 ${n(105+stride2)} 403Q${n(111+stride2)} 401 ${n(106+stride2)} 396L99 376Z`,'#aa785a','#413943',2.7);
  // Near limbs/paws: stride alternation is visible in the stepping interval.
  s += path(`M50 377Q${n(49+stride2)} 390 ${n(47+stride2)} 400Q${n(43+stride2)} 406 ${n(34+stride2)} 404Q${n(28+stride2)} 402 ${n(34+stride2)} 397L40 376Z`,'#c08c69','#413943',2.8);
  s += path(`M101 372Q${n(109-stride1)} 387 ${n(111-stride1)} 399Q${n(115-stride1)} 405 ${n(124-stride1)} 402Q${n(131-stride1)} 399 ${n(123-stride1)} 395L116 371Z`,'#bd8865','#413943',2.8);
  for (const [x,y] of [[20-stride1,402],[108+stride2,402],[36+stride2,402],[126-stride1,400]]) s += path(`M${n(x-4)} ${n(y)}q3 2 6 0`,'none','#563f3e',1.2);
  // Neck and head orient toward the offer; cheek advances into contact.
  const headX = -20 - (contact * 10) + (stroke * 2);
  const headY = 338 + (traveling ? -bob*.35 : 0) + contact*1;
  s += path(`M6 344Q-5 323 ${n(headX+8)} ${n(headY+4)}L${n(headX+28)} ${n(headY+27)}Q12 364 20 369Z`,'#bb8765','#413943',3);
  s += `<g transform="rotate(${n(mix(0,5,contact)-stroke*3)} ${n(headX+10)} ${n(headY+13)})">`;
  s += path(`M${n(headX-16)} ${n(headY+4)}L${n(headX-20)} ${n(headY-18)}Q${n(headX-19)} ${n(headY-23)} ${n(headX-14)} ${n(headY-19)}L${n(headX-2)} ${n(headY-9)}Q${n(headX+8)} ${n(headY-15)} ${n(headX+18)} ${n(headY-10)}L${n(headX+29)} ${n(headY-18)}Q${n(headX+34)} ${n(headY-20)} ${n(headX+34)} ${n(headY-14)}L${n(headX+32)} ${n(headY+2)}Q${n(headX+29)} ${n(headY+22)} ${n(headX+10)} ${n(headY+24)}Q${n(headX-9)} ${n(headY+22)} ${n(headX-16)} ${n(headY+4)}Z`,'#c48f6d','#413943',3.4);
  s += path(`M${n(headX-16)} ${n(headY-17)}l2 13l7-7m20-1l11-6l-2 16`,'#a8755b','#413943',1.8);
  // Face points left, with a cautious eye that softens at the cheek rub.
  const eyeOpen = t > 4.75 ? 1 - smooth(t,5.04,5.22)*.86 : 1;
  if (eyeOpen > .25) s += ellipse(headX-9,headY+1,1.9,2.2*eyeOpen,'#382f37');
  else s += path(`M${n(headX-12)} ${n(headY+2)}q3 2 6 0`,'none','#4a3838',1.6);
  s += path(`M${n(headX-17)} ${n(headY+8)}q-5 2-8 0m10 3q-5 2-8 0`,'none','#f1d0ae',1.2);
  s += path(`M${n(headX-19)} ${n(headY+5)}q-3-2-5 0q2 3 5 1Z`,'#d98d83','#573f43',1.2);
  s += path(`M${n(headX-21)} ${n(headY+7)}q-10 0-19-3m19 6q-9 3-17 5m31-7q12 0 19-4`,'none','#f0d0ad',1,'opacity=".75"');
  s += `</g></g>`;

  // Contact cue: cheek visibly compresses into the open palm; one short responding stroke.
  if (contact > 0) {
    const cx = 485 + contact * 1.5;
    s += ellipse(cx, 360, 12*contact, 8*contact, '#ffd88d',`opacity="${n(.16*contact)}" filter="url(#soft)"`);
    if (t > 3.35 && t < 4.5) s += `<path d="M${n(484+stroke*3)} 349q8-7 16-2" fill="none" stroke="#ffe2a8" stroke-width="2.4" opacity="${n(.75*(1-stroke*.55))}" stroke-linecap="round"/>`;
  }
  // Very light rain threads in foreground, kept off the faces and paws.
  for (const [x,y,h,o] of [[104,250,26,.22],[850,227,30,.19],[785,312,20,.17],[170,326,18,.15],[904,360,24,.16]]) s += `<path d="M${x} ${y}l-4 ${h}" stroke="#becdd0" stroke-width="1.4" opacity="${o}"/>`;
  // Ground-contact shadows anchor both figures and paws.
  s += `<ellipse cx="355" cy="429" rx="74" ry="8" fill="#17212b" opacity=".58"/><ellipse cx="${n(catX+70)}" cy="408" rx="76" ry="7" fill="#17212b" opacity=".56"/>`;
  s += `<rect width="960" height="540" fill="none" stroke="#26313e" stroke-width="12" opacity=".35"/></svg>`;
  return s;
}

export { renderFrame };
