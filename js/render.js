/* Runback • classic-script renderer. All surfaces are local, including the
 * one-time title illustration. World coordinates are in yards, +y upfield. */
(function (RB) {
  'use strict';

  const F = RB.FIELD, W = F.width, L = F.length, E = F.endzone;
  const PI = Math.PI, TAU = PI * 2;
  const ink = '#071629', cream = '#fff7db', gold = '#ffbe28', mint = '#70ffe1';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));

  function box(g, color, x, y, width, height) {
    g.fillStyle = color;
    g.fillRect(x, y, width, height);
  }

  function oval(g, color, x, y, rx, ry = rx) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, TAU);
    g.fillStyle = color;
    g.fill();
  }

  function line(g, color, width, x, y, u, v) {
    g.beginPath();
    g.moveTo(x, y); g.lineTo(u, v);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }

  // Hand-drawn cut-paper layers, in a fixed 660 x 740 design space.
  function paintPoster() {
    const k = Math.min(3, dpr * (w/h <= 1.1 ? Math.min(w,h*.55) : Math.min(w*.55,h*.93)) / 660);
    poster.width = Math.ceil(660 * k);
    poster.height = Math.ceil(740 * k);
    const g = poster.getContext('2d');
    g.scale(k, k);
    g.lineJoin = 'round';
    const black = '#041126', blue = '#16345a', light = '#295883', cyan = '#61efd6';
    const sun = '#ffbf21', orange = '#e67516', white = '#fff4d2', shade = '#a84317';
    function p(fill, d, stroke, width = 8) {
      const path = new Path2D(d);
      if (fill) { g.fillStyle = fill; g.fill(path); }
      if (stroke) { g.lineWidth = width; g.strokeStyle = stroke; g.stroke(path); }
    }
    function dots(x, y, cols, rows, color) {
      for (let j = 0; j < rows; j++) {
        for (let i = j >> 1; i < cols; i++) {
          oval(g, color, x + 9 * i + (j % 2) * 4.5, y + 8 * j, 3 * (1 - j / rows));
        }
      }
    }

    // Floodlit circle and raking speed lines.
    const disc = g.createLinearGradient(0, 77, 0, 573);
    disc.addColorStop(0, '#60e8cf'); disc.addColorStop(1, '#08798c');
    oval(g, disc, 361, 338, 264);
    g.save();
    g.clip();
    dots(390, 78, 26, 43, '#06345155');
    dots(76, 190, 21, 46, '#133e5c44');
    p('#c6ffe377','M60 354L700 94 691 123ZM63 388L457 221 430 263ZM460 441L743 300 724 367Z');
    g.restore();
    p(black,'M361 295L689 132 672 166ZM344 325L694 172 698 211ZM367 509L686 352V418ZM431 566L679 442 672 458Z');
    p(sun,'M402 480L685 377 680 395ZM7 493L386 330 375 356ZM-8 568L264 460 231 493ZM411 147L678 24 573 87Z');
    p(cyan,'M9 594L264 463 223 506ZM429 597L692 477 668 505ZM502 232L677 162 665 180ZM63 349L4 383 106 340Z');
    p(white,'M72 276L78 301 98 305 77 311 70 333 67 312 47 306 67 301ZM518 76L524 99 551 104 523 109 517 132 513 110 488 105 513 100ZM581 538L587 552 601 556 586 559 581 574 577 560 560 556 577 552Z');

    // Far leg, waist and the driving knee.
    p(blue,'M253 439L421 429 464 525Q485 553 534 570L610 545 624 565 565 637 452 647 288 570Z',black,13);
    p(black,'M347 503L430 521 479 592 549 619 608 564 653 572 578 689 419 673 289 568Z');
    p(sun,'M407 477L432 486 474 555 541 591 478 570Z');
    p(blue,'M190 476L332 499 381 581 325 679 260 702 219 798 88 796 138 656 128 553Z',black,14);
    p(black,'M148 520L230 485 336 522 381 585 323 685 256 696 199 765 144 788 227 658 292 616 243 535Z');
    p(light,'M86 583Q108 516 170 497L236 512 298 583 281 637 209 684 110 658Z',black,11);
    p(blue,'M93 591L146 552 233 534 286 586 277 629 190 676 115 644Z');
    p(sun,'M105 555L145 520 184 507 219 515 163 532 98 577ZM99 593L148 556 194 536 152 565 105 610Z');
    p(black,'M123 648L182 645 262 587 242 618 282 604 268 645 212 681 128 673Z');
    dots(162, 579, 9, 7, '#07192a66');

    // Shoulder pads and jersey.
    p(blue,'M258 196L360 173 462 185Q533 187 558 249L575 323 507 365 460 347 409 463 445 499 328 544 194 495 223 430 151 402 85 365 96 302Q108 239 169 224Z',black,14);
    p(light,'M101 314Q109 242 167 233L221 217 185 272 140 298ZM352 217L443 191Q519 182 544 240L513 227 459 233 379 269 404 239Z');
    p(black,'M144 292L202 251 262 297 351 244 401 247 345 290 409 274 475 309 421 415 376 442 414 452 324 487 363 481 419 474 428 496 320 527 224 482 265 470 225 449Z');
    p(blue,'M189 310L306 329 405 287 432 316 385 395 336 454 259 461 201 396Z');
    p(light,'M231 360L289 346 379 319 344 340 286 367ZM329 446L407 366 379 416Z');
    p(sun,'M248 350L383 318 382 347 332 456 283 467 337 362 263 379Z');
    p(white,'M248 350L383 318 383 326 252 358Z');
    p(orange,'M332 456L283 467 296 454 341 439Z');
    p(sun,'M446 224L483 216 503 222 480 252 462 255 478 230 452 235ZM421 269Q503 232 548 256L553 273Q499 250 428 285ZM432 292Q502 258 556 284L560 294Q492 271 438 302Z');
    p(cyan,'M362 197L451 182Q530 178 553 244Q520 196 462 197Z');
    p(black,'M400 302Q484 274 540 308L524 352 423 345ZM217 212L259 299 305 317 365 266 379 211Z');
    p(sun,'M229 263L304 304 352 265 306 326Z');

    // Near forearm, athletic tape and a foreshortened gloved fist.
    p('#9e4527','M432 316Q500 283 557 318L593 413Q598 450 554 478L454 529 402 461 482 401Z',black,12);
    p('#d97639','M442 322Q497 296 552 323L579 398 543 372 506 374 485 395Z');
    p('#fda85a','M524 313L552 324 578 391 549 347Z');
    p('#612838','M474 346L504 377 494 414 544 396 507 417 560 410 467 483 443 453 478 408Z');
    p(white,'M454 420L487 404 539 485 495 508Z',black,7);
    p('#8ab2b7','M482 445L526 482 493 497 469 467 514 481Z');
    p(sun,'M390 421L446 409 490 439 508 496 470 538 390 566 356 543 337 489Z',black,12);
    p(orange,'M347 495L401 506 470 463 493 485 468 531 391 558 353 537Z');
    p(black,'M339 490L359 464 407 468 442 441 462 445 414 488 375 488 397 499 457 473 481 478 410 518 363 521 408 531 464 500 483 503 466 529 392 564 351 540Z');
    p(sun,'M345 491L358 454 398 423 437 424 458 448 435 467 410 453 394 480 373 504Z',black,8);
    p(white,'M351 480L365 450 400 424 428 429 394 440Z');
    p(orange,'M404 530L465 501 451 519 394 548Z');

    // Ball carried underneath the outside arm.
    g.save();
    g.translate(157, 369); g.rotate(-.55);
    p('#a4391b','M0 -129C108 -82 107 66 0 133C-108 78 -106 -78 0 -129Z',black,12);
    p('#e56929','M-5 -119Q-74 -72 -71 9L-31 -35 8 -54 43 -70Q29 -103 -5 -119Z');
    p('#6e2320','M16 -107Q91 3 -17 118L0 127Q132 22 16 -107Z');
    p(white,'M-50 -79Q-12 -103 43 -84L57 -62Q6 -83 -64 -55ZM-56 71Q-5 88 56 67L43 87Q2 105 -42 91Z');
    p(null,'M0 -122Q31 1 0 125',black,5);
    for (let i = -3; i <= 3; i++) line(g,white,6,1,i*13,29,i*13-3);
    g.restore();
    p('#b35428','M80 404L141 427 228 412 259 465 185 509 103 496 62 443Z',black,12);
    p('#6e2430','M86 456L140 472 226 443 236 465 182 502 111 490Z');
    p(white,'M170 425L211 411 241 475 194 495Z',black,6);
    p(sun,'M180 415L195 370 221 354 231 368 223 388 275 375 285 390 277 406 290 422 280 449 220 474Z',black,10);
    p(orange,'M202 429L279 403 283 433 224 469Z');
    p(black,'M209 417L282 394 282 404ZM220 435L289 410 286 422ZM226 452L283 432 278 443Z');
    p(white,'M192 410L204 374 219 364 212 387 266 381Z');

    // Helmet shell, visor, ear guard and cage.
    g.save();
    g.translate(275, 171); g.rotate(-.13);
    p(sun,'M-114 12Q-125 -114 -19 -135Q75 -151 111 -74Q137 -21 105 54L63 95 29 77 -45 107 -101 68Z',black,13);
    p(orange,'M-115 -12Q-87 -48 -5 -42L47 -36 76 -77 111 -65 118 -20 105 43 66 82 31 75 -44 100 -98 62Z');
    p(white,'M-111 -21Q-105 -117 -14 -132Q68 -139 100 -79Q53 -124 -15 -111L-63 -81 -41 -86 -94 -43Z');
    p(black,'M-80 -27Q-80 -104 -24 -135L4 -137Q-44 -108 -55 -30Z');
    p(sun,'M-71 -30Q-70 -103 -15 -136L-9 -137Q-61 -102 -65 -29Z');
    p(black,'M-118 -5Q-64 -37 45 -23L21 50 -62 79 -110 47Z',black,7);
    p('#146d87','M-108 -3Q-60 -23 34 -16L11 21 -81 42 -104 28Z');
    p(cyan,'M-106 -2Q-51 -20 30 -14L3 -7 -85 13 -98 23ZM-76 33L-30 -12 -7 -12 -50 27Z');
    p(white,'M-107 -2L-42 -13 -88 0 -103 12ZM-63 11L-43 -11 -35 -12Z');
    p(black,'M49 -75L102 -89 84 -61 102 -65 51 -28 66 -55 40 -50Z');
    p(white,'M52 -74L96 -85 90 -78 48 -67Z');
    p(sun,'M53 -13Q94 -35 95 19L75 60 49 74 24 44Z',black,8);
    oval(g,black,66,14,14); oval(g,shade,67,11,7);
    p(black,'M-89 51L-47 70 23 27 51 48 11 109 -50 130 -96 111Z');
    p(white,'M-74 98L-4 88 -12 118 -51 127Z');
    const cage = 'M47 27L-36 58 -132 58 -118 100 -59 109 16 90 47 27M-98 59L-88 103M-42 57L-44 108M-125 79L-45 82 34 57';
    p(null,cage,black,14);
    p(null,cage,'#81a8b4',5);
    p(null,'M-132 56L-36 56 44 25M-124 78L-47 80 33 56',white,3);
    g.restore();
    p(cyan,'M63 687L335 594 153 693 34 739ZM292 689L665 536 481 641Z');
    p(sun,'M74 717L391 586 261 656ZM450 682L685 548 580 624Z');
  }


  // Paint the turf once, including the lettering and the exact hazard footprints.
  const apron = 8;
  function buildField(stage, home, away, px) {
    cachedStage = stage;

    field.width = Math.ceil((W + 2*apron) * px);
    field.height = Math.ceil((L + 2*(E+apron) + 22) * px);
    const g = field.getContext('2d'), rand = RB.rng(3679 + stage.index);
    const snow = stage.weather === 'snow', night = stage.weather === 'night';
    const paint = snow ? '#ffffff' : '#f4ffe2cc';
    const grass = {
      clear: ['#207750','#288757'], wind: ['#47844e','#4b8b55'],
      rain: ['#1e6859','#21715f'], night: ['#0e3238','#123a3c'],
      snow: ['#80a7b1','#94b9c0']
    }[stage.weather];
    // y=0 at the away goal line in this surface's local drawing coordinates.
    g.setTransform(px,0,0,px,apron*px,(E+apron)*px);
    box(g,night ? '#17383e' : snow ? '#608893' : '#205548',-apron,-E-apron,W+apron*2,L+2*(E+apron));
    for (let i = 0; i < L; i += 5) box(g,grass[(i/5)%2],0,i,W,5);
    for (let x = 0; x < W; x += .24) box(g,rand()<.5 ? '#fff2d507' : '#06172808',x,0,.14,L);

    // Painted goals and diagonal end caps.
    for (let end = 0; end < 2; end++) {
      const team = end ? home : away;
      const primary = end ? team.secondary : team.primary;
      const secondary = end ? team.primary : team.secondary;
      const y = end ? L : -E;
      box(g,primary,0,y,W,E);
      g.save();
      g.beginPath(); g.rect(0,y,W,E); g.clip();
      for (let x=-5; x<W+6; x+=2.8) line(g,'#ffffff0a',1.4,x,y+E,x+5,y);
      for (let side=0; side<2; side++) {
        for (let j=0; j<3; j++) {
          const x = (side ? W-6 : -1) + j*1.35;
          line(g,secondary,.76,x,y+E,x+4,y);
        }
      }
      g.translate(W/2,y+E/2);
      g.transform(1,-.012,-.16,1,0,0);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 5.8px Impact, "Arial Black", sans-serif';
      const name = team.name.toUpperCase();
      g.scale((W-13)/g.measureText(name).width,1.18);
      g.fillStyle = '#040e22a6'; g.fillText(name,0,.25);
      g.fillStyle = end ? gold : cream; g.fillText(name,0,0);
      g.restore();
    }

    // Turf fibres and snow clumps are seeded independently of the simulation.
    for (let i=0; i<77000; i++) {
      const x=rand()*W, y=rand()*(L+2*E)-E;
      const color = rand()<.52 ? '#071a3211' : '#fcffd714';
      box(g,color,x,y,.025+rand()*.048,.038+rand()*.14);
      if (snow && i%4===0) {
        box(g,'#ecffff44',x,y,rand()*.3,.1);
        if (i%40===0) oval(g,'#ecffff29',x,y,rand()*.68,rand()*.35);
      }
    }
    for (let i=0; i<=L; i++) {
      if (i%5!==0) {
        for (const x of [.28,W*.407,W*.593,W-.98]) box(g,paint,x,i-.048,.7,.096);
      }
      if (i%10===0 && i>0 && i<L) {
        for (let side=0; side<2; side++) {
          g.save();
          g.translate(side ? W-7 : 7,i);
          g.rotate(side ? PI/2 : -PI/2);
          g.fillStyle = paint;
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = 'bold 3.3px Impact, "Arial Black", sans-serif';
          g.fillText(String(Math.min(i,L-i)/10),-1,0);
          g.fillText('0',1,0);
          if (i!==50) {
            g.scale((i<50)===!!side ? -1 : 1,1);
            g.beginPath(); g.moveTo(2.25,-.34); g.lineTo(3,0); g.lineTo(2.25,.34); g.fill();
          }
          g.restore();
        }
      }
    }

    if (night) {
      for (let y=-2; y<L+10; y+=27) {
        for (const x of [6,W-6]) {
          const pool=g.createRadialGradient(x,y,1,x,y,22);
          pool.addColorStop(0,'#b9ffd56e'); pool.addColorStop(.61,'#7be8bb2c'); pool.addColorStop(1,'#93ffe600');
          box(g,pool,x-24,y-24,48,48);
        }
      }
    }
    for (const z of stage.zones) paintZone(g,z,rand);
    finishField(g,stage,rand);
  }

  function paintZone(g,z,rand) {
    const ice = z.type==='ice';
    g.save();
    g.translate(z.x,L-z.y); g.scale(z.rx,z.ry);
    oval(g,ice ? '#a4e4f3ee' : '#13668be6',0,0,1);
    g.lineWidth=.046; g.strokeStyle=ice ? '#f6ffff' : '#68dcee'; g.stroke(); g.clip();
    if (ice) {
      for (let i=-2; i<2; i+=.6) line(g,'#fff9',.17,i,1,i+1.1,-1);
      line(g,'#438299bb',.022,-.4,-1,-.21,-.24);
      line(g,'#438299bb',.022,-.21,-.24,-.69,.38);
      line(g,'#438299bb',.022,-.21,-.24,.38,.51);
    } else {
      for (let i=0; i<14; i++) {
        g.beginPath();
        g.ellipse(rand()*1.8-.9,rand()*1.8-.9,.1+rand()*.22,.07,0,0,PI*1.3);
        g.strokeStyle = i%3 ? '#aeeeffaa' : '#05275a99'; g.lineWidth=.023; g.stroke();
      }
    }
    g.restore();
  }

  const shield = new Path2D('M-.28 -.24H.28V.08L0 .34 -.28 .08Z');
  const dart = new Path2D('M0 -.25L.33 .14 0 .02 -.33 .14Z');
  const bolt = new Path2D('M.04 -.37L-.24 .07H-.03L-.12 .36 .27 -.14H.06L.2 -.37Z');
  const star = new Path2D('M0 -.34L.09 -.11 .33 -.1 .15 .05 .21 .3 0 .17 -.21 .3 -.15 .05 -.33 -.1 -.09 -.11Z');

  function stamp(path,color,x,y,size) {
    c.save(); c.translate(x,y); c.scale(size,size);
    c.fillStyle=color; c.fill(path); c.restore();
  }

  function badge(type,x,y,size) {
    oval(c,ink,x,y,size*.43);
    if (type==='heavy') {
      box(c,cream,x-size*.23,y-size*.21,size*.46,size*.15);
      box(c,cream,x-size*.23,y+size*.06,size*.46,size*.15);
    } else if (type==='speedster') stamp(bolt,gold,x,y,size*.94);
    else if (type==='safety') stamp(star,cream,x,y,size);
    else stamp(shield,mint,x,y,size*.81);
  }

  // Fixed-size particle pool. Positions and velocities use world units.
  const bits=Array.from({length:160},()=>({life:0})), rand=RB.rng(3009);
  let cursor=0;
  function spray(x,y,color,n,power,kind) {
    if (motion.matches) n=Math.ceil(n*.22);
    for (let i=0;i<n;i++) {
      const p=bits[cursor], a=rand()*TAU, v=power*(.35+rand()*.65);
      cursor=(cursor+1)%bits.length;
      p.x=x; p.y=y; p.vx=Math.cos(a)*v; p.vy=Math.sin(a)*v;
      p.color=color; p.kind=kind;
      p.life=p.ttl=kind==='confetti' ? 1.3+rand() : .2+rand()*.26;
      p.z=kind==='confetti' ? 1.8 : .05;
      p.vz=kind==='confetti' ? 8+rand()*9 : 2+rand()*4;
    }
  }

  function onEvent(e,s) {
    if(e.type==='slip' && poses[e.id]) poses[e.id].missedAt=clock;
    if (s.attract) return;
    const x=e.x, y=e.y;
    switch (e.type) {
      case 'alert': alerts[e.id]=clock+.4; break;
      case 'touchdown':
        for (let i=0;i<7;i++) spray(x,y,[cream,gold,mint,'#fb7547'][i%4],18,12,'confetti');
        break;
      case 'catch':
        if (e.clean) { spray(x,y,mint,14,8); spray(x,y,cream,1,0,'ring'); }
        break;
      case 'tackle':
        spray(x,y,'#ff7841',18,8); spray(x,y,cream,1,0,'ring');
        break;
      case 'pancake': case 'breakTackle':
        spray(x,y,gold,16,8); spray(x,y,cream,1,0,'ring'); break;
      case 'blockStart': case 'shed': case 'land':
        spray(x,y,cream,8,5); break;
      case 'splash':
        spray(x,y,'#a5f7ff',16,7); spray(x,y,'#bcfcff',1,0,'ring'); break;
      case 'slip': case 'lungeMiss': case 'juke': case 'hurdle':
        spray(x,y,s.stage.weather==='snow' ? cream : '#c4d97d',12,5); break;
    }
  }

  function effects(s,dt,ground) {
    const r=s.returner;
    if (ground) {
      cutDelay-=dt;
      if (cutDelay<=0 && r.speed>RB.TUNE.returner.run*.44 && Math.cos(lastFace-r.facing)<.88) {
        spray(r.x,r.y,s.stage.weather==='snow' ? cream : '#c4d97d',6,4);
        cutDelay=.14;
      }
      if (cutDelay<=0) lastFace=r.facing;
    }
    for (let i=0;i<bits.length;i++) {
      const p=bits[i];
      if (p.life<=0 || (p.kind==='ring')!==ground) continue;
      p.life-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt;
      p.z+=p.vz*dt; p.vz-=16*dt;
      if (p.y>cy+RB.VIEW.ahead || p.y<cy-RB.VIEW.behind-3) continue;
      const [x,y,k]=screen(p.x,p.y,Math.max(.035,p.z));
      c.globalAlpha=clamp(p.life/p.ttl*1.7,0,1);
      if (ground) {
        const radius=(1-p.life/p.ttl)*2.6;
        if(radius>.05) disc(p.x,p.y,radius,radius,rgb(p.color),-5);
      } else if (p.kind==='confetti') box(c,p.color,x,y,Math.cos(p.life*14)*k*.18,k*.18);
      else line(c,p.color,2,x,y,x-p.vx*k*.031,y+(p.vz+p.vy*.5)*k*.031);
    }
    c.globalAlpha=1;
  }

  const weatherBits=Array.from({length:420},()=>({x:rand(),y:rand(),z:rand(),rate:rand()+.55}));
  const wrap=(n,m)=>((n%m)+m)%m;
  // An off-axis perspective frustum. Solve the vertical focal length from
  // the two ground intercepts. Aspect ratio only affects horizontal coverage.
  const pitch = 51 * PI/180, sn = Math.sin(pitch), cs = Math.cos(pitch);
  const depth = 32;
  let canvas, overlay, poster, progress, gl, c, w, h, dpr, cx, cy, focal, base, cachedStage;
  let clock, snap, cutDelay, lastFace, program, uniforms, meshes, texture, kits;
  const field = document.createElement('canvas');
  const {sin, cos, hypot} = Math;
  const mix = (a,b,t) => a+(b-a)*t;
  const sat = t => clamp(t,0,1);
  function smooth(t) { t=sat(t); return t*t*(3-2*t); }
  const cameraDepth = (y,z) => depth + cs*(y-cy) - sn*z;
  function screen(x,y,z=0) {
    const k=focal/cameraDepth(y,z);
    return [w/2+(x-cx)*k,base-(sn*(y-cy)+cs*z)*k,k];
  }
  function camera(r,dt) {
    const {ahead,behind}=RB.VIEW;
    cy=r.y;
    focal=h/(sn*ahead/(depth+cs*ahead)+sn*behind/(depth-cs*behind));
    base=h-focal*sn*behind/(depth-cs*behind);
    const span=w*depth/focal;
    // Keep the carrier clear of the touch controls even along either boundary.
    const edge=Math.min(W/2,Math.max(0,span/2-Math.min(9,span*.39)));
    const x=clamp(r.x+clamp(r.vx*.13,-span*.075,span*.075),edge,W-edge);
    cx=snap ? x : mix(cx,x,1-Math.exp(-dt*12));
    cx=clamp(cx,r.x-span*.34,r.x+span*.34);
    snap=false;
  }

  // Each mesh is submitted once per pass. Instance columns are the local
  // frame scaled by half-extents, then translation and material parameters.
  const vertex = `#version 300 es
    layout(location=0) in vec3 p;
    layout(location=1) in vec3 n;
    layout(location=2) in vec3 X;
    layout(location=3) in vec3 Y;
    layout(location=4) in vec3 Z;
    layout(location=5) in vec3 center;
    layout(location=6) in vec4 color;
    uniform vec4 eye;
    uniform vec4 lens;
    out vec3 world, normal, local;
    flat out vec4 mat;
    void main(){
      mat=color; local=p;
      world=center+mat3(X,Y,Z)*p;
      normal=normalize(X*n.x/dot(X,X)+Y*n.y/dot(Y,Y)+Z*n.z/dot(Z,Z));
      vec3 v=world-vec3(eye.xy,0);
      float d=eye.z+lens.w*v.y-lens.z*v.z;
      gl_Position=vec4(v.x*lens.x,eye.w*d+(lens.z*v.y+lens.w*v.z)*lens.y,d-12.,d);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    uniform sampler2D atlas;
    uniform vec4 park;
    uniform vec4 eye;
    uniform vec4 lens;
    uniform vec3 weather;
    in vec3 world, normal, local;
    flat in vec4 mat;
    out vec4 outColor;
    void main(){
      float farEdge=park.x-world.y;
      if(farEdge<0.) discard;
      vec3 col=mat.rgb;
      float id=mat.a, alpha=1.;
      if(id==-1.) {
        vec2 uv=(world.xy+park.yz)/park.ww;
        uv.y=weather.x*(weather.z/park.w-uv.y);
        col=texture(atlas,uv).rgb;
      } else if(id==11.) {
        vec2 coord=(local.xy+1.)*.5;
        col=texture(atlas,vec2(coord.x,(weather.z+22.*coord.y)/(weather.z+22.))).rgb*.74;
      } else if(id<=-2.) {
        float r=length(local.xy);
        if(r>1.) discard;
        if(id==-2.) alpha=.58*(1.-smoothstep(.12,1.,r));
        else if(id==-3.) alpha=.32*(1.-smoothstep(.0,1.,r));
        else if(id==-4.) alpha=r>.89 ? .98 : .13;
        else if(id==-5.) alpha=r>.93 ? .94 : .10;
        else alpha=1.-smoothstep(.77,1.,r);
      } else if(id<10.) {
        vec3 N=normalize(normal);
        vec3 V=normalize(vec3(eye.x,eye.y-eye.z*lens.w,eye.z*lens.z)-world);
        vec3 L=normalize(vec3(-.53,.38,.79));
        float gloss=id==1. ? .72 : id==2. ? .31 : id==3. ? .54 : .075;
        if(id==2.) {
          // Procedural leather panels in object space, with two white bands
          // and raised-looking cross stitches along just the dorsal seam.
          vec3 q=normalize(local);
          float u=abs(local.z);
          float a=atan(q.x,q.y);
          float aa=clamp(fwidth(local.z)*.5,.008,.09);
          float stripe=1.-smoothstep(.069-aa,.069+aa,abs(u-.62));
          float seam=1.-smoothstep(.025,.11+aa,abs(sin(2.*a)));
          col*=1.-.54*seam;
          col=mix(col,vec3(1.,.94,.79),stripe);
          if(u<.36 && abs(a)<.34 && (abs(a)<.058 || abs(fract(local.z*10.+.5)-.5)<.24))
            col=vec3(1.,.94,.80);
        } else if(id==3. && abs(local.x)<.19) {
          col=abs(local.x)<.115 ? vec3(.04,.08,.14) : vec3(1.,.96,.81);
          gloss=.6;
        }
        float light=.62+.22*N.z+.36*max(dot(L,N),0.);
        float spec=pow(max(dot(normalize(L+V),N),0.),id==2. ? 18. : 32.);
        float rim=pow(1.-max(dot(N,V),0.),3.);
        col=col*light+vec3(.86,.97,1.)*(gloss*spec+.09*rim);
      }
      float y=gl_FragCoord.y/weather.y;
      col*=1.-.25*smoothstep(.82,1.,1.-y);
      col=mix(col,vec3(.018,.07,.13),.60*smoothstep(.84,1.,y));
      outColor=vec4(col,alpha);
    }`;

  function mesh(vertices,indices,capacity) {
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    function attr(i,size,stride,offset,divisor) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride*4,offset*4);
      gl.vertexAttribDivisor(i,divisor);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    attr(0,3,6,0,0); attr(1,3,6,3,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    const buf=gl.createBuffer(), data=new Float32Array(capacity*16);
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    for(let i=0;i<5;i++) attr(i+2,i===4?4:3,16,i*3,1);
    return {vao,buf,data,count:0,length:indices.length};
  }
  function flush(m) {
    if(!m.count) return;
    gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,m.data,0,m.count*16);
    gl.drawElementsInstanced(gl.TRIANGLES,m.length,gl.UNSIGNED_SHORT,0,m.count);
    m.count=0;
  }
  // Revolve a radius profile about the local z-axis.
  function lathe(rings,n,cap) {
    const v=[], ix=[];
    rings.forEach(([z,r],j)=>{
      const [a,b]=rings[Math.max(0,j-1)], [d,e]=rings[Math.min(rings.length-1,j+1)];
      for(let i=0;i<n;i++) {
        const x=cos(TAU*i/n), y=sin(TAU*i/n);
        v.push(x*r,y*r,z,x*(d-a),y*(d-a),b-e);
        const k=j*n+i,l=j*n+(i+1)%n;
        if(j) ix.push(k-n,l-n,k,k,l-n,l);
      }
    });
    return mesh(v,ix,cap);
  }
  function setup() {
    function compile(kind,src) {
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,src); gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    program=gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    uniforms={};
    for(const key of ['eye','lens','park','weather']) uniforms[key]=gl.getUniformLocation(program,key);
    const verts=[],ix=[];
    for(let axis=2;axis>=0;axis--) for(const sign of [1,-1]) {
      const n=[0,0,0], k=verts.length/6;
      n[axis]=sign;
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        const p=n.slice();
        p[(axis+1)%3]=u; p[(axis+2)%3]=v;
        verts.push(...p,...n);
      }
      ix.push(k,k+1,k+2,k,k+2,k+3);
    }
    const arc=(n,point)=>Array.from({length:n+1},(_,i)=>{
      const t=PI*(i/n-.5);
      return [sin(t),cos(t)*(point ? 1-.29*sin(t)**2 : 1)];
    });
    meshes={
      plane:mesh(verts.slice(0,24),ix.slice(0,6),256),
      cube:mesh(verts,ix,2048),
      round:lathe(arc(7),10,1024),
      helmet:lathe(arc(12),20,32),
      leather:lathe(arc(24,true),32,4),
      limb:lathe([[-1,0],[-.91,.8],[-.6,1],[.2,.94],[.82,.71],[1,0]],9,512),
      rod:lathe([[-1,0],[-.995,1],[-.96,1],[.96,1],[.995,1],[1,0]],8,640),
      jersey:lathe([[-1,0],[-.97,.69],[-.45,.76],[.46,1],[.82,.95],[1,.6],[1,0]],12,32)
    };
    texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    cachedStage=null;
  }
  const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
  const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
  const add=(p,q,d=1)=>[p[0]+d*q[0],p[1]+d*q[1],p[2]+d*q[2]];
  const unit=v=>{const d=hypot(...v)||1; return [v[0]/d,v[1]/d,v[2]/d];};
  const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const navy=rgb(ink), white=rgb(cream), yellow=rgb(gold), aqua=rgb(mint);
  function put(m,p,color,a,b,d,U=X,V=Y,N=Z,mat=0) {
    const arr=m.data, i=m.count++*16;
    for(let j=0;j<3;j++) {
      arr[i+j]=a*U[j]; arr[i+j+3]=b*V[j]; arr[i+j+6]=d*N[j];
      arr[i+j+9]=p[j]; arr[i+j+12]=color[j];
    }
    arr[i+15]=mat;
  }
  function bar(mesh,p,q,col,r,extend=0) {
    const delta=sub(q,p), n=unit(delta), u=unit(cross(Math.abs(n[2])>.9?Y:Z,n));
    put(mesh,add(p,delta,.5),col,r,r,hypot(...delta)*.5+extend,u,cross(n,u),n);
  }
  function disc(x,y,rx,ry,col,mat,z=.01) {
    put(meshes.plane,[x,y,z-1],col,rx,ry,1,X,Y,Z,mat);
  }

  function finishField(g,stage,rand) {
    const paint=stage.weather==='snow'?'#f8ffff':'#f6fce3e0';
    for(let i=0;i<=L;i+=5) box(g,paint,0,i-.067,W,.134);
    for(const x of [-.46,W]) box(g,cream,x,-E,.46,L+2*E);
    for(const y of [-E-.4,L+E]) box(g,cream,-.46,y,W+.92,.4);
    for(const x of [-1.8,W+1.7]) {
      for(let y=-E;y<L+E;y+=2) box(g,'#faffdddd',x,y,.11,1.2);
      box(g,'#09162e55',x<0?-8:W+2,20,6,60);
      box(g,'#fffadaaa',x<0?-8:W+2,20,6,.1);
      box(g,'#fffadaaa',x<0?-8:W+2,80,6,.1);
    }
    // A strip below the turf texture holds the crowd and padded fascia.
    g.translate(-apron,L+E+apron);
    const width=W+apron*2;
    box(g,'#172538',0,0,width,22);
    const palette=[stage.team.primary,stage.team.secondary,stage.team.primary,'#516080',
      '#e6deca','#1c3257','#2e3e52','#914039','#cc9952'];
    for(let j=24;j>=0;j--) {
      const y=1.9+j*.84;
      box(g,'#07142a',0,y-.46,width,.14);
      for(let i=.25;i<width;i+=.61) {
        const x=i+rand()*.14;
        if(x%13<1.4 || rand()<.055) continue;
        const shirt=palette[Math.floor(rand()*palette.length)];
        const face=rand()<.45?'#ad7454':'#e7b688';
        const head=y+.14+rand()*.14;
        oval(g,'#030f20',x,y-.16,.31,.27);
        box(g,shirt,x-.214,y-.32,.428,.47);
        oval(g,shirt,x,y+.04,.292,.175);
        line(g,shirt,.13,x-.206,y+.08,x-.268,y+(rand()<.18 ? .54:-.225));
        line(g,shirt,.13,x+.206,y+.08,x+.277,y+(rand()<.18 ? .54:-.236));
        box(g,'#0004',x-.21,y-.32,.42,.12);
        oval(g,face,x,head,.144,.166);
        oval(g,rand()<.6?'#182132':palette[Math.floor(rand()*5)],x,head+.074,.15,.122);
      }
    }
    box(g,'#06152a',0,0,width,1.3);
    g.font='bold 1px Impact, sans-serif'; g.textAlign='center';
    for(let x=0;x<width;x+=8) {
      box(g,x%16?stage.team.primary:'#142948',x,.06,7.94,1.1);
      g.save(); g.translate(x+4,.64); g.scale(1,-1);
      g.textBaseline='middle'; g.fillStyle=x%16?cream:gold;
      g.fillText(x%16?stage.team.venue.toUpperCase():'RUNBACK',0,0,6.7);
      g.restore();
    }
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,field);
    gl.generateMipmap(gl.TEXTURE_2D);
    kits={home:rgb(RB.HOME.secondary),away:rgb(stage.team.primary),trim:rgb(stage.team.secondary)};
  }

  function stadium() {
    const {plane,cube,rod}=meshes;
    const width=W+2*apron, length=L+2*(E+apron);
    // A shallower sideline keeps the bench and boards in frame on phones.
    const lane=clamp(w*depth/focal*.289,2.5,apron);
    put(plane,[W/2,L/2,-1],white,width/2,length/2,1,X,Y,Z,-1);
    flush(plane);
    function tier(origin,u,v,span) {
      const slope=add(v,Z,.31), center=add(origin,slope,10.98);
      put(plane,add(center,Z,-1),white,span,11,1,u,slope,Z,11);
      put(cube,add(origin,Z,-.54),navy,span,.16,.56,u,v,Z);
      put(cube,add(add(origin,Z,-.14),v,-.19),kits.away,span,.047,.074,u,v,Z);
    }
    tier([W/2,L+E+apron,1.08],X,Y,width/2);
    tier([W/2,-E-apron,1.08],X,[0,-1,0],width/2);
    tier([-lane,L/2,1.08],Y,[-1,0,0],length/2+22);
    tier([W+lane,L/2,1.08],Y,X,length/2+22);
    flush(plane);
    for(const side of [-1,1]) {
      const x=side===1?W:0;
      for(let y=5;y<L;y+=5) {
        if(y<cy-RB.VIEW.behind-3 || y>cy+RB.VIEW.ahead+2) continue;
        disc(x+side*.88+.16,y-.12,.62,.61,navy,-3);
        put(cube,[x+side*.88,y,.27],navy,.29,.44,.27);
        put(cube,[x+side*.88,y,.55],yellow,.29,.38,.02);
        numerals(Math.min(y,L-y),[x+side*.88,y,.58],X,Z,Y,navy,0,true);
        if(y<20 || y>80) continue;
        const bx=x+side*(lane*.55+.4);
        disc(bx+.23,y-.17,.97,2.57,navy,-2);
        put(cube,[bx,y,.47],white,.33,1.88,.08);
        put(cube,[bx+side*.29,y,.71],side>0?kits.away:kits.home,.085,1.9,.25);
        for(const d of [-1,1]) put(cube,[bx,y+d*1.46,.21],navy,.27,.08,.21);
        if(lane<4.1) continue;
        put(rod,[bx-side,y+1.6,.37],rgb('#ff6028'),.31,.31,.37);
        put(rod,[bx-side,y+1.6,.75],white,.32,.32,.055);
      }
      for(const y of [0,L,L+E,-E]) put(cube,[x+side*.17,y,.26],rgb('#ff6429'),.095,.095,.26);
    }
    for(const y of [-E,L+E]) {
      if(y>cy+RB.VIEW.ahead || y<cy-RB.VIEW.behind-7) continue;
      const x=W/2;
      put(rod,[x,y,1.7],yellow,.09,.09,1.7);
      put(rod,[x,y,1],kits.away,.23,.23,1);
      bar(rod,[x-3.1,y,3.4],[x+3.1,y,3.4],yellow,.09);
      for(const d of [-3.1,3.1]) put(rod,[x+d,y,7.4],yellow,.074,.074,4);
    }
  }

  // The longitudinal axis is free to tilt through the line of sight.
  // The lace normal rides around it independently.
  function football(p,axis,up,scale) {
    const u=unit(cross(up,axis)),v=cross(axis,u);
    put(meshes.leather,p,leather,scale*3.35/36,scale*3.35/36,scale*5.5/36,u,v,axis,2);
  }
  const leather=rgb('#bf5228');
  function kick(b) {
    if(b.state==='held' || b.y>cy+RB.VIEW.ahead || b.y<cy-RB.VIEW.behind-2) return;
    const air=b.state==='air', loose=b.state==='loose', t=b.looseTime||0;
    const angle=air?b.t*b.hang*12.8:loose?b.hang*12.8+8*t+.42*sin(t*14):.18;
    const dir=Math.atan2(b.y-(b.from?.y??RB.TUNE.kick.fromY),b.x-(b.from?.x??W/2))+
      (loose ? .62*sin(t*9) : .055*sin(angle*.46));
    const across=[sin(dir),-cos(dir),0], travel=[cos(dir),sin(dir),0];
    const axis=add(add([0,0,cos(angle)],travel,sin(angle)),across,.09*sin(angle*.65));
    const wobble=(air?angle*.22:3*t)+.12*sin(angle);
    const up=add(add([0,0,0],cross(across,axis),cos(wobble)),across,sin(wobble));
    // Magnify the airborne ball like a broadcast close-up, easing back to
    // regulation size as the receiver closes his hands.
    const size=air?1+1.38*smooth(b.z/3):loose?1.38:1;
    const z=b.z+(air?1.48*smooth((b.t-.88)/.12):.16);
    football([b.x,b.y,z],unit(axis),up,size);
    const shadow=.29+.043*b.z;
    disc(b.x,b.y,shadow,shadow*.86,navy,b.z>3?-3:-2);
    if(air && b.z>2) disc(b.x,b.y,.43,.43,white,-5);
    if(b.state==='tee') put(meshes.rod,[b.x,b.y,.05],yellow,.13,.13,.05);
  }

  // Segment masks for physical jersey numerals. Both sides follow the
  // torso frame, including the pitch of a block and the roll into a dive.
  const masks=[119,36,93,109,46,107,123,37,127,111];
  function numerals(n,center,right,front,up,color,width,flat=false) {
    for(const face of flat?[-1]:[-1,1]) {
      const p=flat?center:add(center,front,face*.214*width);
      for(const [i,d] of Array.from(String(n),Number).entries()) {
        for(let j=0;j<7;j++) {
          if(!(masks[d]&(1<<j))) continue;
          const row=Math.floor(j/3), horiz=j%3===0;
          const x=(n<10?0:i*.18-.09)+(horiz?0:j%3===1?-.056:.056);
          const pos=add(add(p,right,-x*face),up,.14-row*.14-(horiz?0:.07));
          put(meshes.cube,pos,color,horiz ? .074:.022,.013,horiz ? .023:.071,right,front,up,10);
        }
      }
    }
  }

  let poses,alerts;
  const skins=['#8d4c30','#c28458','#703927','#edaa7f','#a9623e'].map(rgb);
  const visor=rgb('#102036'), metal=rgb('#b4cbd2'),sole=rgb('#273851');
  const bulkOf=a=>a.type==='heavy'?1.21:a.type==='speedster' ? .92:1.06;
  const between=(a,b,t)=>add(a,sub(b,a),t);
  const angleTo=(a,b)=>Math.atan2(sin(b-a),cos(b-a));

  function torsoAxes(ff,rr,tilt,roll,twist) {
    const up=unit(add(add([0,0,cos(tilt)],ff,sin(tilt)),rr,roll));
    const front=unit(cross(up,add(rr,ff,twist)));
    return {up,front,right:cross(front,up)};
  }

  // Solve both pad frames first, including when a partner is just off camera.
  // Their spacing comes from shoulder depth and lean, not collision radii.
  function blockFrames(s) {
    const frames=Object.create(null);
    for(const b of s.blockers) {
      const bl=b.block;
      if(!bl) {
        const d=b.target;
        if(d && d.state==='run') {
          const range=hypot(d.x-b.x,d.y-b.y)-b.radius-d.radius;
          const ready=smooth((2.5-range)/2);
          if(ready) {
            const heading=Math.atan2(d.y-b.y,d.x-b.x);
            frames[b.id]={ready,heading};
            frames[d.id]={ready,heading:heading+PI};
          }
        }
        continue;
      }
      const d=s.defenders.find(a=>a.id===bl.defenderId);
      const {t,dur,progress,driveX,driveY}=bl;
      const face=Math.atan2(d.y-b.y,d.x-b.x), f=[cos(face),sin(face),0], r=[f[1],-f[0],0];
      const vx=(b.vx+d.vx)/2, vy=(b.vy+d.vy)/2;
      const load=smooth(t/.12);
      // Absorb the change in velocity at the start of the finish.
      const strength=load*smooth(Math.abs(dur-t-.4)/.09);
      const drive=clamp((vx*driveX+vy*driveY)*strength,-1,1);
      const lateral=clamp((vx*r[0]+vy*r[1])*strength,-1,1);
      const left=dur*(1-progress), finish=sat(1-left/.4);
      const win=bl.outcome==='pancake';
      const push=win?smooth(finish/.55):0, fall=win?smooth((finish-.25)/.75):0;
      const shed=win?0:smooth(finish), release=win?smooth((finish-.18)/.31):smooth((finish-.18)/.56);
      // Pick a shoulder to attack. A swim over the pad and a counter inside
      // it share the same pulse, then give way to the final rip or drive.
      const side=(b.number+d.number)%2?1:-1;
      const swim=sin(PI*sat(((t+.47)%1.04-.12)/.44))**2*smooth((t-.24)/.18)*smooth(left/.4);
      const hit=sin(PI*sat(t/.19))**2*(motion.matches ? .45:1);
      const gap=.77+.14*(bulkOf(d)-1)-.074*hit-.032*drive+.06*push;
      const mid=[(b.x+d.x)*.5,(b.y+d.y)*.5,0];
      const sway=.065*lateral+.03*side*swim;
      for(const a of [b,d]) {
        const away=a===d, sign=away?-1:1;
        const phase=t*(away?2.38:2.75)+(away ? .27:0)+.21*push;
        const step=sin(TAU*phase), weight=.032*step;
        const twist=(.064*lateral+.05*step+side*(away ? .21:.1)*swim)*(1-fall)+side*shed*(away ? .52:-.32);
        const roll=(.07*lateral-.05*step)*sign*(1-fall)+side*shed*(away?-.26:.24);
        const tilt=away?mix(.36-.11*hit-.055*drive+.25*shed,-1.53,fall):
          .66+.05*drive+.085*hit-.34*push+.55*fall+.29*shed;
        const height=away ? .78-.12*hit-.08*shed:.696-.093*hit+.14*push-.17*fall-.06*shed;
        const z=mix(height+.021*cos(2*TAU*phase),.24,away?fall:0);
        // Feet can advance under the blocker as he extends. On a shed
        // separate the hips across the line before the shoulders pass.
        const back=gap*.5+.601*sin(tilt);
        const offset=away?mix(back,.64,fall):back-.45*fall;
        const hip=add(add([mid[0],mid[1],z],f,sign*(-offset+.27*shed)),r,
          sway+weight*sign+side*sign*(.05+.43*shed));
        const heading=face+(away?PI:0)+side*shed*(away ? .34:-.22);
        const ff=[cos(heading),sin(heading),0], rr=[ff[1],-ff[0],0];
        const {up,front,right}=torsoAxes(ff,rr,tilt,roll,twist);
        frames[a.id]={heading,hip,up,right,front,shoulder:add(hip,up,.601),bulk:bulkOf(a),
          hit,phase,swim,side,release,fall,shed,tilt,roll,twist,away};
      }
      frames[b.id].other=frames[d.id];
      frames[d.id].other=frames[b.id];
    }
    return frames;
  }

  // Hold each planted cleat in world space. Recover just above the turf
  // and lead the next contact by half a stance at the pair's velocity.
  function chop(a,pose,rig,side,rr,ff) {
    const key=side>0?'rightFoot':'leftFoot';
    const cycle=rig.phase+(side>0 ? .5:0);
    const step=Math.floor(cycle), flight=sat((cycle-step-.56)/.44);
    const lead=(.09+.15*(1-flight))*smooth(a.block.t/.08);
    const foot=add(add([rig.hip[0]+lead*a.vx,rig.hip[1]+lead*a.vy,.113],
      rr,side*(.315*rig.bulk+.065*rig.fall)),ff,side*.118-(rig.away ? .015:.035)+.24*rig.fall);
    let plant=pose[key];
    if(!plant || plant.step!==step || plant.block!==a.block) {
      plant=pose[key]={step,block:a.block,point:plant?.block===a.block?plant.next:foot};
    }
    plant.next=foot;
    const ankle=between(plant.point,foot,smooth(flight));
    ankle[2]+=(.105+.18*rig.fall)*sin(PI*flight);
    return ankle;
  }

  // The blocker punches between the numbers and the pad edge. The defender
  // caps the outside of each pad. Offset the glove centre by its radius.
  function blockArm(rig,side,joint,hand,elbow,amount) {
    const {away,other,swim,release,hit}=rig;
    const active=side===(away?-rig.side:rig.side);
    const sweep=active?swim:0;
    const x=away ? .36+.09*sweep:.13-.045*sweep;
    const y=away ? .18-.13*sweep:.199*other.bulk+.079;
    const z=away ? .156+.235*sweep:-.112-.068*sweep-.032*hit;
    let target=add(add(add(other.shoulder,other.right,-side*x*other.bulk),other.front,y),other.up,z);
    // Peel away before the pad goes out of reach.
    const arm=sub(target,joint), length=hypot(...arm);
    if(length>.71) target=add(joint,arm,.71/length);
    hand=between(hand,target,amount*(1-release));
    // Two equal links. Project the elbow pole into the plane normal to
    // the shoulder-to-glove axis. Low inside elbows oppose wide high ones.
    const axis=sub(hand,joint);
    const pole=add([0,0,away?-.46+1.24*sweep:-1],rig.right,side*(away?1:.24));
    const bend=unit(cross(axis,cross(pole,axis)));
    const mid=between(joint,hand,.5);
    const solved=add(mid,bend,Math.sqrt(Math.max(.001,.355**2-hypot(...axis)**2/4)));
    return [hand,between(elbow,solved,amount*(1-release))];
  }

  function athlete(a,s,dt,frame) {
    const hero=a===s.returner, away=!!a.type, state=a.state, t=a.stateTime;
    const {round,limb,rod}=meshes;
    const bulk=hero?1:bulkOf(a);
    const top=away?kits.away:kits.home, trim=away?kits.trim:yellow;
    const pants=away?white:yellow, skin=skins[(a.number||7)%skins.length];
    const helmet=away?(s.stage.team.id==='rattlers'?white:trim):yellow;
    const accent=away?white:yellow;
    const block=!!a.block;
    const dive=state==='lunge',prone=state==='prone';
    const tackle=s.result?.tacklerId===a.id, down=state==='tackled';
    const stun=state==='stunned',win=state==='celebrate';
    const juke=state==='juke'?sin(PI*sat(t/RB.TUNE.moves.juke.dur)):0;
    const jump=state==='hurdle'?sat(a.z/RB.TUNE.moves.hurdle.height):0;
    const land=state==='land'?sin(PI*sat(t/RB.TUNE.moves.hurdle.land)):0;
    const spin=state==='spin'?TAU*smooth(t/RB.TUNE.moves.spin.dur):0;
    const catchPose=hero && s.ball.state==='air' && hypot(a.x-s.ball.x,a.y-s.ball.y)<3.6;
    const pose=poses[a.id]??={phase:(a.number||0)*.31,heading:a.facing,bend:0,v:a.speed,carry:a.x<W/2?-1:1};
    const blend=1-Math.exp(-dt*18);
    const ease=(key,val)=>pose[key]=mix(pose[key]??val,val,blend);
    const ready=block?(pose.ready||0)*(1-smooth(a.block.t/.12)):ease('ready',frame?.ready||0);
    const impact=block?smooth(a.block.t/.075):0;
    const pancake=prone && a.proneKind==='pancake';
    if(block) {
      pose.lastBlock=frame;
      pose.exitTime=clock;
      pose.offset=sub(frame.hip,[a.x,a.y,0]);
    }
    const exit=block?0:1-smooth((clock-(pose.exitTime??-1))/.24);
    const rig=block?frame:exit?pose.lastBlock:null;
    const exert=impact+exit;
    const stumble=stun?smooth((a.stunDur-t)/.32):0;
    const miss=stun?sin(PI*sat((clock-(pose.missedAt??-1))/.4)):0;
    const stagger=stumble*smooth(t/.085)*(1-smooth(t/.85));
    const face=tackle?Math.atan2(s.returner.y-a.y,s.returner.x-a.x):
      catchPose?Math.PI/2:pancake||stun?pose.heading:
      frame?.ready?a.facing+angleTo(a.facing,frame.heading)*ready:a.facing;
    const delta=angleTo(pose.heading,face);
    pose.heading+=delta*blend;
    if(block) pose.heading+=angleTo(pose.heading,rig.heading)*impact;
    const heading=pose.heading+spin;
    const rr=[sin(heading),-cos(heading),0], ff=[cos(heading),sin(heading),0];
    const reach=ease('reach',+catchPose), score=ease('win',+win);
    const run=ease('run',sat(a.speed/4)*(block||prone||dive||down||tackle||stun?0:1));
    const pace=sat(a.speed/RB.TUNE.returner.sprint);
    const lean=ease('acc',clamp((a.speed-pose.v)*.12,-.13,.16));
    pose.v=mix(pose.v,a.speed,1-Math.exp(-dt*6));
    const turn=ease('bend',-clamp(delta*.85,-.42,.42)*run);
    const sidestep=(a.jukeSide||0)*juke;
    const wobble=stagger*sin(13*t)*.24;
    const brace=ease('stun',stumble);
    const rise=prone?smooth(((a.proneDur??RB.TUNE.defenders[a.type].prone)-t)/.42):1;
    const fall=away && rig?rig.fall:0;
    const flat=pancake?rise:fall || (tackle||down?mix(tackle && a.proneKind==='tackle'?1:0,1,smooth(s.phaseTime/.37)):
      prone?(a.proneKind==='miss'?1:smooth(t/.22))*rise:dive?smooth(t/.23):0);
    const back=pancake||fall?-1:1;
    const sprawl=pancake?rise:fall || (prone&&!tackle?smooth((t-.02)/.2)*rise:0);
    const diveHeight=dive ? .52*sin(PI*sat(t/RB.TUNE.lunge.dur)):0;
    const stride=1.55+2.66*pace;
    pose.phase=(pose.phase+dt*(stun?2.35: a.speed/stride))%1;
    const cycle=TAU*pose.phase;
    const idle=motion.matches?0:sin(clock*3+(a.number||7));
    const sway=.037*idle*(1-run)+.028*sin(cycle)*run;
    const hipZ=mix(.851+.083*run-.043*run*cos(cycle*2)-(away ? .10:.17)*ready-.12*brace-.16*land-.1*juke+.055*score,
      .24,flat)+diveHeight+(a.z||0);
    let hip=[a.x+rr[0]*sway,a.y+rr[1]*sway,hipZ];
    if(rig) hip=between(hip,block?rig.hip:add([a.x,a.y,0],pose.offset),exert);
    if(tackle) {
      // The sim decelerates the two bodies independently after the whistle.
      // Keep the tackler's arms in contact as they settle to the turf.
      hip[0]=mix(hip[0],s.returner.x-ff[0]*1.13,flat);
      hip[1]=mix(hip[1],s.returner.y-ff[1]*1.13,flat);
      hip[2]+=.11*flat;
    }
    let tilt=mix(.21+.19*pace+lean+(away?-.07:.14)*ready+.25*land-.27*score+.44*brace+.27*stagger-.14*reach,
      back*1.53,flat);
    let roll=(turn+wobble+.36*sidestep)*(1-flat);
    let twist=.22*sin(cycle-.8)*run*(1-flat)+.22*stagger*sin(10*t);
    if(rig) {
      tilt=mix(tilt,rig.tilt,exert);
      roll=mix(roll,rig.roll,exert);
      twist=mix(twist,rig.twist,exert);
    }
    const {up,front,right}=impact===1?rig:torsoAxes(ff,rr,tilt,roll,twist);
    const at=(p,x,y,z)=>add(add(add(p,right,x),front,y),up,z);
    const shoulder=at(hip,0,0,.601);
    // Lift the chin independently of the back. Keep the whole cage on
    // this frame, including the backward rock on first contact.
    const nod=rig?mix(-.25*ready,(1-fall)*(.09-tilt-.23*rig.hit),exert):-.25*ready;
    const crown=add(add([0,0,0],up,cos(nod)),front,sin(nod)), look=cross(crown,right);
    const head=add(add(shoulder,look,.061),crown,.285);
    const helmetAt=(x,y,z)=>add(add(add(head,right,x),look,y),crown,z);
    const locked=exert>.4 || flat>.25;
    // Soft ambient contact plus a directional shadow for each large mass.
    const shadow=(p,r)=>disc(p[0]+p[2]*.33,p[1]-p[2]*.24,r,r*.81,navy,-3);
    shadow(shoulder,.65*bulk); shadow(head,.39); shadow(hip,.56);
    disc(hip[0],hip[1],.59,.47,navy,a.z>.1?-3:-2);
    if(hero) {
      disc(a.x,a.y,.84,.84,navy,-4,.014);
      disc(a.x,a.y,.795,.795,a.immune>0?aqua:yellow,-4,.017);
    }
    put(round,hip,pants,.235*bulk,.175*bulk,.174,right,front,up);
    put(meshes.jersey,at(hip,0,0,.332),top,.327*bulk,.218*bulk,.357,right,front,up);
    put(round,at(hip,0,0,.069),navy,.242*bulk,.18*bulk,.052,right,front,up);
    numerals(a.number||7,at(hip,0,0,.374),right,front,up,accent,bulk);
    bar(rod,shoulder,head,skin,.112);

    if(!a.hasBall || (Math.abs(a.x-W/2)>3 && state==='spin')) pose.carry=a.x<W/2?-1:1;
    for(const side of [-1,1]) {
      const legHip=add(hip,rr,side*.126*bulk);
      const phase=(pose.phase+(side>0 ? .5:0))%1;
      // Stance travels backwards at ground speed. During recovery the
      // heel folds first and the knee leads the foot back out in front.
      const stance=.29, flight=sat((phase-stance)/(1-stance));
      const strideY=phase<stance?stride*(stance/2-phase):
        stride*stance*(-.5+smooth((flight-.18)/.75))-.26*sin(TAU*flight)*sin(PI*flight);
      const lift=sin(PI*flight)*(.38+.23*pace+.22*cos(PI*flight));
      const drive=sin(phase*TAU);
      const wide=side*(.14*bulk+.155*(1-run)+.09*juke);
      let fy=mix(side*.13,strideY,run)+stagger*(.16+drive*.23);
      let fz=.106+lift*run+.19*stagger*Math.max(0,drive);
      let fx=wide+(1-run)*pace*.24*drive-.24*sidestep;
      if(jump) {
        fy=mix(fy,side>0 ? .8:-.69,jump);
        fz=mix(fz,side>0 ? .68:.85,jump)+a.z;
      }
      let ankle=add(add([a.x,a.y,fz],ff,fy),rr,fx);
      if(block) ankle=between(ankle,chop(a,pose,rig,side,rr,ff),impact);
      if(exit) ankle=between(ankle,add([a.x,a.y,0],pose['ankle'+side]),exit);
      if(block) pose['ankle'+side]=sub(ankle,[a.x,a.y,0]);
      ankle=add(ankle,sub(at(legHip,side*(.073+.22*sprawl),-.08-.19*diveHeight,-.93+.082*sprawl),ankle),flat);
      // Open the knees over the cleats when the hips sink into a wide base.
      const leg=sub(ankle,legHip),len=hypot(...leg);
      const bendDir=unit(cross(add(rr,ff,-side*.32*exert*(1-flat)),leg));
      const knee=add(add(legHip,leg,.5),bendDir,Math.sqrt(Math.max(.001,.48**2-len*len*.25)));
      bar(limb,legHip,knee,pants,.144*bulk,.074);
      put(round,knee,pants,.107*bulk,.117*bulk,.115);
      bar(limb,knee,ankle,away?top:white,.101*bulk,.035);
      const sock=add(ankle,sub(knee,ankle),.36);
      bar(rod,ankle,sock,away?white:navy,.078*bulk,.012);
      const toeDir=unit(add(ff,Z,-1.55*lift*run-flat*.75));
      const shoe=add(add(ankle,toeDir,.057),Z,-.034);
      put(round,shoe,navy,.089,.173,.075,rr,toeDir,cross(rr,toeDir));
      put(round,add(shoe,Z,-.041),away?sole:yellow,.086,.17,.037,rr,toeDir,cross(rr,toeDir));
      if(ankle[2]<.37) disc(ankle[0],ankle[1],.19,.23,navy,-2);

      const joint=at(shoulder,.304*bulk*side,0,-.009);
      const carry=hero&&a.hasBall&&side===pose.carry;
      const tuck=ease('carry'+side,+carry)*(1-reach);
      const swing=-cos(phase*TAU+.63)*run;
      let elbow=at(joint,side*(.11+.05*brace),.29*swing-.105,-.31+.084*Math.abs(swing));
      let hand=at(elbow,side*-.06,.28,.105+.28*swing);
      function aim(amount,ex,ey,ez,hx,hy,hz) {
        if(!amount) return;
        elbow=add(elbow,sub(at(joint,side*ex,ey,ez),elbow),amount);
        hand=add(hand,sub(at(joint,side*hx,hy,hz),hand),amount);
      }
      aim(ready,.069,.14,-.32,-.106,.4,-.16);
      aim(brace,.28,.02,-.2,.49,.09+.2*side*sin(11*t),-.29);
      aim(miss,.14,.27,.2,.07,.49,.49);
      aim(reach,.04,.27,.08,-.18,.43,.37);
      aim(tuck,.123,-.194,-.317,.058,.155,-.185);
      aim(flat*(1-tuck),.09,.045,.31,.07,.04,.63);
      aim(sprawl,.288,.085,.059,.215,.115,.36);
      aim(ease('push'+side,prone?1-rise:0),.17,.18,-.13,.06,.29,-.44);
      if(tackle) aim(flat,.11,.03,.24,-.105,.16,.46);
      aim(score,.12,.02,.31,.18,.08,.68);
      if(rig) {
        const finish=exert*rig.release;
        if(rig.shed) {
          if(!away) aim(finish,.25,-.04,-.19,.46,-.26,-.37);
          else if(side===-rig.side) aim(finish,.31,.16,.08,.21,.46,.26);
          else aim(finish,.16,-.24,-.22,.22,-.01,-.49);
        } else if(!away) aim(finish,.09,.28,-.15,-.04,.62,-.11);
        [hand,elbow]=blockArm(rig,side,joint,hand,elbow,exert);
      }
      put(round,joint,top,.166*bulk,.21*bulk,.163,right,front,up);
      bar(limb,joint,elbow,skin,.103*bulk,.046);
      const cuff=add(joint,sub(elbow,joint),.54);
      bar(rod,joint,cuff,top,.137*bulk);
      bar(rod,add(joint,sub(cuff,joint),.68),cuff,trim,.139*bulk);
      bar(limb,elbow,hand,skin,.094*bulk,.042);
      bar(rod,hand,add(hand,sub(elbow,hand),.29),white,.073*bulk);
      put(round,hand,away?top:yellow,.082,.102,.091,right,front,up);
      if(carry) {
        const axis=unit(sub(hand,elbow));
        const p=add(add(elbow,sub(hand,elbow),.55),up,.094);
        football(add(p,right,side*.079),axis,right,1.08);
      }
    }
    // Open cage, dark visor, crown stripe and ear pads.
    put(meshes.helmet,head,helmet,.171,.199,.183,right,look,crown,3);
    put(round,helmetAt(0,.127,-.041),visor,.153,.101,.102,right,look,crown,1);
    for(const side of [-1,1]) {
      put(round,helmetAt(.136*side,.043,-.056),helmet,.046,.09,.102,right,look,crown);
      bar(rod,helmetAt(.15*side,.06,-.06),helmetAt(.117*side,.24,-.103),metal,.013);
      bar(rod,helmetAt(.117*side,.24,-.103),helmetAt(.104*side,.215,-.163),metal,.012);
    }
    for(const z of [-.104,-.16]) bar(rod,helmetAt(-.12,.232,z),helmetAt(.12,.232,z),metal,.012);
    if(away&&!locked) {
      const [x,y,k]=screen(...head), size=clamp(k*.59,11,22), v=y-.24*k-size*.54;
      const pulse=(alerts[a.id]||0)-clock;
      if(pulse>0) {
        oval(c,'#ef5328',x,v,size*.59);
        c.fillStyle=cream; c.textAlign='center'; c.font='900 '+size+'px Arial';
        c.fillText('!',x,v+size*.35);
      } else if(a.type!=='chaser') badge(a.type,x,v,size);
    }
  }

  function atmosphere(stage) {
    const wx=stage.weather;
    if(wx==='clear'||wx==='night') return;
    const t=motion.matches?0:clock, wind=stage.wind;
    const count=Math.min(weatherBits.length,w*h/(wx==='wind'?10400:2600)+39);
    for(let i=0;i<count;i++) {
      const p=weatherBits[i],v=t*p.rate,scale=1+p.z;
      const x=wrap(p.x*w+(wx==='wind'?wind.x*v*30:wx==='rain'?-v*92:sin(v)*26)-cx*20,w);
      const y=wrap(p.y*h+cy*14+v*(wx==='rain'?565:wx==='snow'?58:-wind.y*29),h);
      if(wx==='snow') oval(c,'#ffffffce',x,y,scale*1.09);
      else if(wx==='rain') line(c,'#c4ebff70',1,x,y,x-1.8*scale,y+8*scale);
      else line(c,i%3?'#fffbd381':gold,i%3?1:2.4,x,y,x+wind.x*(i%3?4:.94),y-wind.y*(i%3?4:.94));
    }
  }
  function hints(s) {
    const r=s.returner, b=s.ball;
    const tip=(x,y,angle,col)=>{
      c.save(); c.translate(x,y); c.rotate(angle);
      stamp(dart,ink,0,0,38); stamp(dart,col,0,0,27);
      c.restore();
    };
    if(b.state==='air' || b.state==='loose') {
      const [x,y]=screen(b.x,b.y,b.z);
      const target=b.state==='air'?b.landing:b;
      const [tx,ty]=screen(target.x,target.y);
      if(tx<0||tx>w||ty>h) {
        tip(clamp(tx,15,w-15),clamp(ty,h*.25,h-80),Math.atan2(tx-w/2,base-ty),gold);
      } else if(y<(h<=520?64:87) || b.y>cy+RB.VIEW.ahead) {
        tip(clamp(x,16,w-16),h<=520?73:99,PI,cream);
      }
    }
    if(s.phase!=='run') return;
    for(const a of s.defenders) {
      const dx=a.x-r.x,dy=a.y-r.y;
      if(a.awake!==true || dy>RB.VIEW.ahead || dx*dx+dy*dy>144 ||
          (a.state!=='run'&&a.state!=='lunge')) continue;
      const [x,y]=screen(a.x,a.y,1);
      if(x>=0 && x<=w && y<=h) continue;
      const bottom=y>h;
      tip(bottom?clamp(x,w*.36,w*.62):x<0?15:w-15,
        bottom?h-79:clamp(y,h*.25,h-78),Math.atan2(dx,dy),'#ff7453');
    }
  }

  function init(el) {
    canvas=el;
    poster=document.getElementById('poster');
    overlay=document.getElementById('weather');
    progress=document.getElementById('progress-fill');
    c=overlay.getContext('2d');
    gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
    if(!gl) {
      // Keep the title and controls functional when a driver blocks WebGL.
      const message=document.createElement('p');
      message.className='graphics-error';
      message.textContent='Runback needs WebGL 2. Enable hardware acceleration or try another browser.';
      canvas.after(message);
      resize();
      return;
    }
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{setup();snap=true;});
    setup();
    resize();
  }

  function resize() {
    const ratio=Math.min(2,window.devicePixelRatio||1);
    if(w===canvas.clientWidth&&h===canvas.clientHeight&&ratio===dpr) return;
    w=canvas.clientWidth; h=canvas.clientHeight; dpr=ratio;
    canvas.width=overlay.width=Math.round(w*dpr);
    canvas.height=overlay.height=Math.round(h*dpr);
    c.setTransform(dpr,0,0,dpr,0,0);
    snap=true;
    if(poster) paintPoster();
  }

  function reset(s) {
    snap=true; clock=cutDelay=0; lastFace=s.returner.facing;
    poses=Object.create(null); alerts=Object.create(null);
    for(const p of bits) p.life=0;
  }

  function draw(s,f) {
    if(!gl || !s || !w || !h || (f.paused&&!snap) || gl.isContextLost()) return;
    const dt=f.paused?0:f.dt, demo=f.mode==='attract';
    clock+=dt;
    const r=s.returner, b=s.ball;
    camera(r,dt);
    if(cachedStage!==s.stage) buildField(s.stage,f.home,f.away,25);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(.025,.074,.13,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(uniforms.eye,cx,cy,depth,1-2*base/h);
    gl.uniform4f(uniforms.lens,2*focal/w,2*focal/h,sn,cs);
    gl.uniform4f(uniforms.park,cy+RB.VIEW.ahead,apron,E+apron,W+apron*2);
    gl.uniform3f(uniforms.weather,field.width/field.height,canvas.height,L+2*(E+apron));
    c.clearRect(0,0,w,h);
    stadium();
    if(!demo) {
      if(b.landing.visible) {
        const {x,y,r}=b.landing;
        disc(x,y,r,r,aqua,-5);
        const radius=r*(1-.89*b.t);
        disc(x,y,radius,radius,white,-5);
      }
      effects(s,dt,true);
    }
    kick(b);
    const frames=blockFrames(s);
    for(const list of [s.defenders,s.blockers,[r]]) for(const a of list) {
      if(a.y>cy+RB.VIEW.ahead || a.y<cy-RB.VIEW.behind-4) continue;
      const [x,,k]=screen(a.x,a.y);
      if(x < -3*k || x>w+3*k) continue;
      athlete(a,s,dt,frames[a.id]);
    }
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    flush(meshes.plane);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    for(const mesh of Object.values(meshes)) flush(mesh);
    if(!demo) {
      effects(s,dt,false);
      atmosphere(s.stage);
      hints(s);
      progress.style.transform='scaleX('+sat(r.y/L)+')';
    }
  }
  RB.Render={init,resize,reset,onEvent,draw};
})(globalThis.RB = globalThis.RB || {});
