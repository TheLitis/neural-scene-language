const layer=(id,shapes,extra={})=>({id,shapes,...extra});
const p=(d,fill,stroke='#493b36',sw=3)=>({type:'path',d,fill,stroke,strokeWidth:sw,strokeLinejoin:'round',strokeLinecap:'round'});
const e=(cx,cy,rx,ry,fill,stroke='#493b36',sw=2)=>({type:'ellipse',cx,cy,rx,ry,fill,stroke,strokeWidth:sw});
const rect=(x,y,width,height,fill,stroke='#493b36',sw=2)=>({type:'rect',x,y,width,height,fill,stroke,strokeWidth:sw});
const line=(x1,y1,x2,y2,stroke='#493b36',sw=3)=>({type:'line',x1,y1,x2,y2,stroke,strokeWidth:sw,strokeLinecap:'round'});
const bg={layers:[
 layer('wall',[rect(0,0,960,540,'#dbad78','#614b45',0),p('M0 0H960V63Q760 27 540 60Q260 24 0 70Z','#493f49','#493f49',0),p('M0 486Q230 451 459 484Q700 452 960 487V540H0Z','#80604e','#80604e',0)]),
 layer('rafters',[p('M0 80L310 0H349L68 95Z','#765649','#765649',0),p('M589 0H623L928 88L899 99Z','#765649','#765649',0),line(30,99,289,26,'#a88061',5),line(663,25,928,99,'#a88061',5)]),
 layer('window',[rect(694,78,228,237,'#332f42','#573f3d',9),rect(708,91,200,211,'#92c4c0','#f0c888',3),p('M708 270Q758 228 788 265T908 249V302H708Z','#678e79','#678e79',0),line(808,92,808,301,'#dbc69e',8),line(708,197,908,197,'#dbc69e',7),p('M690 75L672 55L670 323L693 315Z','#965d4b','#604445',3),p('M918 76L943 55V324L919 314Z','#965d4b','#604445',3),rect(680,309,252,14,'#bb8059','#634447',3),line(744,284,744,301,'#d7e5cb',2),line(864,280,864,298,'#d7e5cb',2)]),
 layer('shelves',[rect(55,167,241,16,'#754b43'),rect(70,183,12,135,'#604842'),rect(272,183,12,135,'#604842'),rect(72,152,42,15,'#c27b4f'),rect(122,130,38,37,'#d7bd91'),rect(173,145,44,22,'#607879'),rect(234,125,34,42,'#bd8e62'),line(135,130,135,166,'#f1dfb8',2),line(251,126,251,165,'#f1dfb8',2),p('M367 200Q394 180 419 201L414 265H368Z','#99654b','#644a42',3),p('M369 199L393 183L417 199L411 211L370 210Z','#c28b60','#644a42',2),
 {type:'line',x1:346,y1:224,x2:442,y2:224,stroke:'#e6bb7c',strokeWidth:3}],
 layer('table',[p('M102 395Q316 365 554 388L601 426Q339 403 83 430Z','#a96649','#62463f',4),p('M110 422L139 422L130 519L108 519Z','#62463f','#62463f',0),p('M546 418L569 420L595 520L574 520Z','#62463f','#62463f',0),line(131,444,567,437,'#d39161',4),p('M225 389Q266 365 302 389L290 399L231 400Z','#f1e4c8','#6d5448',2),p('M295 390L342 383L365 391L337 402Z','#e7d4ae','#6d5448',2),p('M159 379Q169 362 186 376L191 392L158 394Z','#7c9a8b','#554844',2)]),
 layer('dust',[{type:'circle',cx:649,cy:134,r:3,fill:'#fff1c8',opacity:.8},{type:'circle',cx:650,cy:180,r:2,fill:'#fff1c8',opacity:.65},{type:'circle',cx:658,cy:244,r:2.5,fill:'#fff1c8',opacity:.7},{type:'circle',cx:618,cy:280,r:2,fill:'#fff1c8',opacity:.6},{type:'circle',cx:685,cy:222,r:2,fill:'#fff1c8',opacity:.7}]))
]};
const apprentice={anchors:{eye:{layer:'head',x:52,y:20},palm:{layer:'reachingArm',x:0,y:0}},layers:[
 layer('coat',[p('M -2 0 Q-44 10 -54 84L-39 141L51 142L57 62Q43 10 18 2Z','#52716d','#344b50',4),p('M-29 24Q0 42 37 22L41 49Q8 62 -36 49Z','#c08a57','#344b50',3),p('M-13 67L14 67L14 140H-20Z','#d4b58a','#79604e',2),line(-9,57,14,57,'#edcc91',3),line(-9,79,14,79,'#edcc91',3),line(-9,102,14,102,'#edcc91',3),p('M-40 141Q3 129 54 141L59 157L-47 158Z','#394856','#344b50',4)]),
 layer('head',[e(0,0,48,48,'#d99b70','#503f42',4),p('M-46 -7Q-44 -58 8 -55Q48 -49 48 -15Q20 -39 -16 -28Q-33 -23 -46 -7Z','#554654','#443944',3),p('M-38 -28Q-9 -54 23 -41Q-1 -36 -27 -14Z','#bd7655','#bd7655',0),e(17,8,7,9,'#fff0d6','#483b3c',1),e(19,9,3.8,5.2,'#30454a','#30454a',1),p('M32 27Q24 35 14 29','none','#8c4f4f',2),p('M-40 5Q-52 6 -51 18Q-50 26 -41 22Z','#d99b70','#503f42',2)]),
 layer('armBase',[p('M0 0Q35 7 67 31L59 50Q26 39 -7 25Z','#d99b70','#503f42',3)],{transform:{x:441,y:312,rotation:4}}),
 layer('reachingArm',[p('M0 0Q30 -7 61 -30L72 -15Q41 16 6 22Z','#d99b70','#503f42',3),p('M58 -28Q70 -42 80 -37L88 -32L101 -36Q107 -32 99 -25L91 -19Q107 -18 109 -12Q108 -6 99 -10L88 -10Q100 -4 96 1Q92 5 82 -3L70 0Z','#d99b70','#503f42',2)],{transform:{x:432,y:331,rotation:-22}}),
 layer('bodyHead',[e(456,325,1,1,'none','none',0)])
]};
// Correct positioning: art body/head coordinates authored in scene-local coordinates.
apprentice.layers[0].transform={x:490,y:315};
apprentice.layers[1].transform={x:489,y:262};
apprentice.layers.pop();
const whale={anchors:{grip:{layer:'body',x:27,y:28}},layers:[
 layer('ribbon',[p('M21 25Q-4 34 -12 58Q-17 73 4 78Q22 82 10 96Q2 104 -8 97L-16 108Q7 121 24 104Q41 85 20 70Q6 61 4 53Q3 44 31 39Z','#dc5149','#8c3d43',2),p('M-9 96L-27 90L-16 108Z','#f2a17e','#8c3d43',1)]),
 layer('body',[p('M-61 8Q-55 -23 -17 -34Q19 -46 53 -19Q66 -8 71 8Q49 4 34 18Q9 35 -17 22Q-42 13 -61 8Z','#4f91a0','#315b68',3),p('M-42 -12Q-10 -38 22 -28Q-1 -22 -23 -1Z','#8dc5b8','#527c83',1),p('M-60 8Q-40 8 -22 22Q-3 35 21 24L12 42Q-8 47 -25 32Q-42 19 -60 8Z','#e6cb99','#315b68',2),p('M-4 24L7 38L17 23Z','#e6cb99','#315b68',2),p('M18 7Q28 1 36 8Q29 15 20 13Z','#315b68','#315b68',0),e(35,-12,3,3,'#fff1cf','#315b68',1),e(36,-12,1.3,1.5,'#263944','#263944',0),p('M54 -11Q65 -19 70 -25L70 -12L80 -18L74 -4L62 1Z','#8dc5b8','#315b68',2),p('M-7 -26L1 -3M11 -31L17 -10M29 -28L33 -15','none','#d4e5bd',2)]),
]};
export function makeProject(){return {width:960,height:540,fps:24,duration:6,background:'#c79b70',events:{gust:1.55,catch:3.58,delight:4.15},assets:{attic:bg,apprenticeArt:apprentice,whaleArt:whale},actors:[
{id:'room',asset:'attic'},
{id:'girl',asset:'apprenticeArt',tracks:{'parts.reachingArm.x':[{at:0,value:409},{at:2.8,value:409},{at:3.35,value:432,ease:'out'},{at:3.58,value:432},{at:4.3,value:432},{at:6,value:432}],'parts.reachingArm.y':[{at:0,value:355},{at:2.8,value:355},{at:3.35,value:331,ease:'out'},{at:3.58,value:331},{at:4.3,value:331},{at:6,value:331}],'parts.reachingArm.rotation':[{at:0,value:5},{at:2.8,value:5},{at:3.35,value:-22,ease:'out'},{at:3.58,value:-22},{at:4.3,value:-20,ease:'smooth'},{at:6,value:-20}],'parts.head.rotation':[{at:0,value:0},{at:1.55,value:-7,ease:'out'},{at:3.5,value:7,ease:'out'},{at:4.2,value:-3,ease:'smooth'},{at:6,value:-2}] }},
{id:'paperWhale',asset:'whaleArt',tracks:{x:[{at:0,value:375},{at:1.5,value:375},{at:2.0,value:477,ease:'out'},{at:2.8,value:631,ease:'smooth'},{at:3.48,value:552,ease:'out'},{at:3.62,value:552},{at:4.15,value:554,ease:'smooth'},{at:6,value:552}],y:[{at:0,value:358},{at:1.5,value:358},{at:2.0,value:282,ease:'out'},{at:2.8,value:175,ease:'smooth'},{at:3.48,value:170,ease:'out'},{at:3.62,value:170},{at:4.15,value:158,ease:'smooth'},{at:6,value:168}],rotation:[{at:0,value:0},{at:1.5,value:0},{at:2.0,value:-17,ease:'out'},{at:2.8,value:-5,ease:'smooth'},{at:3.48,value:0,ease:'out'},{at:3.62,value:0},{at:4.15,value:-4,ease:'smooth'},{at:6,value:-2}]}}
],shots:[{id:'oneTake',start:0,end:6,camera:{x:0,y:0,width:960}}]};}





