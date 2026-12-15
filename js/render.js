/* Runback • classic-script renderer. All surfaces are local, including the
 * one-time title illustration. World coordinates are in yards, +y upfield. */
(function (RB) {
  'use strict';

  const F = RB.FIELD, W = F.width, L = F.length, E = F.endzone;
  const PI = Math.PI, TAU = PI * 2;
  const ink = '#071629', cream = '#fff7db', gold = '#ffbe28', mint = '#70ffe1';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let canvas, c, poster, w, h, dpr, scale, cx, cy, ox, oy, snap, shake, clock;
  const field = document.createElement('canvas');
  let cachedStage, density;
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


  // Stadium cache. The outer stands tile horizontally on ultrawide screens.
  const apron = 16, top = L + E + apron, fw = W + apron * 2, fh = top + E + apron;
  function buildField(stage, home, away, px) {
    cachedStage = stage;
    density = px;
    field.width = Math.ceil(fw * px);
    field.height = Math.ceil(fh * px);
    const g = field.getContext('2d'), rand = RB.rng(3679 + stage.index);
    const snow = stage.weather === 'snow', night = stage.weather === 'night';
    const paint = snow ? '#ffffff' : '#f4ffe2cc';
    const grass = {
      clear: ['#28805a','#2b895e'], wind: ['#47844e','#4b8b55'],
      rain: ['#1e6859','#21715f'], night: ['#0e3238','#123a3c'],
      snow: ['#79a3aa','#82acb1']
    }[stage.weather];
    // y=0 at the away goal line in this surface's local drawing coordinates.
    g.setTransform(px,0,0,px,apron*px,(E+apron)*px);
    box(g,'#0b2034',-apron,-E-apron,fw,fh);
    box(g,night ? '#163239' : '#25524a',-5,-E-5,W+10,L+2*E+10);
    for (let i = 0; i < L; i += 5) box(g,grass[(i/5)%2],0,i,W,5);
    for (let x = 0; x < W; x += .24) box(g,rand()<.5 ? '#fff2d507' : '#06172808',x,0,.14,L);

    // Painted goals, diagonal end caps and goal-line pylons.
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
      g.font = '5.4px Impact, "Arial Black", sans-serif';
      const name = team.name.toUpperCase();
      g.scale((W-13)/g.measureText(name).width,1.18);
      g.fillStyle = '#040e22a6'; g.fillText(name,0,.25);
      g.fillStyle = end ? gold : cream; g.fillText(name,0,0);
      g.restore();
    }

    // Turf fibres and snow clumps are seeded independently of the simulation.
    for (let i=0; i<59000; i++) {
      const x=rand()*W, y=rand()*(L+2*E)-E;
      const color = rand()<.52 ? '#071a3210' : '#fcffd712';
      box(g,color,x,y,.025+rand()*.075,.04+rand()*.19);
      if (snow && i%4===0) {
        box(g,'#ecffff44',x,y,rand()*.3,.1);
        if (i%40===0) oval(g,'#ecffff29',x,y,rand()*.68,rand()*.35);
      }
    }
    for (let i=0; i<=L; i++) {
      if (i%5===0) {
        box(g,paint,0,i-.05,W,.1);
      } else {
        for (const x of [.28,W*.407,W*.593,W-.98]) box(g,paint,x,i-.048,.7,.096);
      }
      if (i%10===0 && i>0 && i<L) {
        for (let side=0; side<2; side++) {
          g.save();
          g.translate(side ? W-7 : 7,i);
          g.rotate(side ? PI/2 : -PI/2);
          g.fillStyle = paint;
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = '2.9px Impact, "Arial Black", sans-serif';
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

    // Opposite sidelines with benches, equipment, yard markers and stands.
    for (let side=0; side<2; side++) {
      g.save();
      if (side) { g.translate(W,0); g.scale(-1,1); }
      const team = side ? away : home;
      box(g,'#e8efe0',-.62,-E-.55,.62,L+2*E+1.1);
      box(g,'#102739',-5.3,-E-4,.35,L+2*E+8);
      box(g,'#bac0b1',-5.15,-E-4,.12,L+2*E+8);
      for (let j=-9; j<111; j+=1.25) box(g,'#d8e5d588',-2.24,j,.1,.68);
      for (let i=0; i<=L; i+=10) {
        box(g,ink,-1.86,i-.48,.97,.96);
        box(g,'#ff803b',-1.9,i-.49,.18,.98);
        g.save(); g.translate(-1.3,i);
        if (side) g.scale(-1,1);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = 'bold .55px Arial'; g.fillStyle = cream;
        g.fillText(String(Math.min(i,L-i)),0,0); g.restore();
      }
      for (let i=-6; i<108; i+=11) {
        box(g,'#081f3099',-4.44,i+.2,.95,6.2);
        box(g,'#768695',-4.56,i,.88,6);
        box(g,'#d2d4ca',-4.48,i,.31,6);
        box(g,'#d2d4ca',-4.08,i,.31,6);
        box(g,'#b24123',-4.4,i+7,1.06,1.3);
        box(g,'#fff1d4',-4.4,i+7,1.06,.25);
        for (let j=0; j<6; j++) {
          const x=-3.15+rand()*.61, y=i+j+rand()*.6;
          oval(g,ink,x+.12,y+.1,.34,.49);
          oval(g,j%4 ? team.primary : '#cdd2c6',x,y,.29,.45);
          oval(g,j%4 ? team.secondary : ink,x+.09,y,.22);
        }
      }
      for (let x=-5.65; x>-apron-.3; x-=.74) {
        box(g,'#1e394e',x-.37,-E-apron,.56,fh);
        for (let y=-E-apron; y<top; y+=.61) {
          if (rand()<.16 || (y+15)%12<1.1) continue;
          const t=rand(), yy=y+rand()*.19;
          oval(g,t<.35 ? team.primary : t<.49 ? team.secondary : t<.7 ? '#42617b' : '#0a2037',x,yy,.31,.28);
          oval(g,rand()<.5 ? '#bd8465' : '#e6bd93',x+.05,yy,.14);
          oval(g,'#081c35ae',x-.025,yy,.12);
        }
      }
      box(g,'#04182b5e',-apron,-E-apron,apron-5.2,fh);
      g.restore();
    }
    for (const y of [-E,0,L,L+E]) {
      box(g,'#f6f4da',0,y-.22,W,.44);
      for (const x of [-.38,W+.38]) box(g,'#ff5d23',x-.19,y-.22,.38,.44);
    }
    for (const y of [-E,L+E]) {
      const sign = y<0 ? 1 : -1;
      g.save(); g.translate(W/2,y); g.scale(1,sign);
      for (const color of ['#04152859','#ffcd30']) {
        if (color==='#04152859') g.translate(.3,.45);
        else g.translate(-.3,-.45);
        line(g,color,.24,0,-1.3,0,1);
        line(g,color,.22,-3.2,1,3.2,1);
        for (const x of [-3.2,3.2]) line(g,color,.2,x,1,x,3);
      }
      g.restore();
    }
    for (const z of stage.zones) paintZone(g,z,rand);
    if (night) {
      for (let y=-2; y<L+10; y+=22) {
        for (const x of [5,W-5]) {
          const pool=g.createRadialGradient(x,y,1,x,y,22);
          pool.addColorStop(0,'#afffae3a'); pool.addColorStop(1,'#93ffe600');
          box(g,pool,x-27,y-27,54,54);
          box(g,'#d4ffff',x===5 ? -5 : W+4.6,y-2,.4,4);
        }
      }
    }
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

  function camera(s,dt) {
    const r=s.returner, kicking=s.phase==='ready'||s.phase==='kick';
    const target=s.ball.state==='loose' ? s.ball : s.ball.landing;
    const dx=kicking ? target.x-r.x : 0, dy=kicking ? target.y-r.y : 0;
    // Hold a wider view during the kick, then track in as the ball descends.
    // Short portrait screens also need room below the runner for the thumbs.
    const shortPhone=w<h && h<850;
    const follow=shortPhone ? clamp(.5-228/h,.14,.245) : .245;
    const depth=Math.max(45,32/(follow+.5));
    const approach=kicking && !motion.matches ? clamp((.89-s.ball.t)/.44,0,1) : 0;
    const base=Math.min(w/(w>=h ? W+7 : 24),h/(depth+14*approach));
    const zoom=Math.min(base,w/(Math.abs(dx)+9),h/(Math.abs(dy)+18));
    const ease=snap ? 1 : 1-Math.exp(-dt*7);
    scale=snap ? zoom : Math.min(scale+(zoom-scale)*ease,zoom);
    const vw=w/scale, vh=h/scale;
    const midX=r.x+dx*.5;
    const midY=r.y+dy*.5;
    const lead=kicking ? Math.min(.18+.05*approach,follow) : follow;
    const yLead=Math.min(lead*vh,(vh-Math.abs(dy))*.5-9);
    const xEdge=Math.min(W/2,vw*.5-3.5);
    const yEdge=Math.min(L/2,vh*.5-E-5);
    const x=clamp(midX,xEdge,W-xEdge), y=clamp(midY+yLead,yEdge,L-yEdge);
    cx=snap ? x : cx+(x-cx)*ease;
    cy=snap ? y : cy+(y-cy)*ease;
    // Keep both endpoints inside the safe area on abrupt changes of direction.
    if (kicking) {
      const maxX=(vw-Math.abs(dx))*.5-3;
      const maxY=(vh-Math.abs(dy))*.5-7;
      cx=clamp(cx,midX-maxX,midX+maxX);
      cy=clamp(cy,midY-maxY,midY+maxY);
    }
    snap=false;
    ox=w/2-cx*scale; oy=h/2+cy*scale;
    if (shake>0 && !motion.matches) {
      ox+=Math.sin(clock*143)*shake*27;
      oy+=Math.cos(clock*112)*shake*19;
    }
    shake=Math.max(0,shake-dt);
  }

  function stadium(s,f) {
    // Cache at the normal zoom even when the returner runs away from the kick.
    const px=clamp(Math.ceil(Math.min(w/(w>=h ? W+7 : 24),h/45)*dpr),15,32);
    if (cachedStage!==s.stage || density!==px) buildField(s.stage,f.home,f.away,px);
    const left=ox-apron*scale, y=oy-top*scale;
    const q=scale/px;
    const right=left+field.width*q;
    box(c,'#0b2034',0,0,w,h);
    const slice=9*px;
    for (let x=left; x>0; x-=slice*q) c.drawImage(field,0,0,slice,field.height,x-slice*q,y,slice*q,field.height*q);
    for (let x=right; x<w; x+=slice*q) c.drawImage(field,field.width-slice,0,slice,field.height,x,y,slice*q,field.height*q);
    // Explicitly crop the cache so software canvases also avoid scaling offscreen pixels.
    const sx=Math.max(0,-left/q), sy=Math.max(0,-y/q);
    const sw=Math.min(field.width,(w-left)/q)-sx;
    const sh=Math.min(field.height,(h-y)/q)-sy;
    c.drawImage(field,sx,sy,sw,sh,left+sx*q,y+sy*q,sw*q,sh*q);
  }


  const digits = Array.from({length:100}, (_,n) => String(n));
  const ballPath = new Path2D('M0 -.58C.46 -.38 .46 .38 0 .58C-.46 .38 -.46 -.38 0 -.58Z');
  const shield = new Path2D('M-.28 -.24H.28V.08L0 .34 -.28 .08Z');
  const dart = new Path2D('M0 -.25L.33 .14 0 .02 -.33 .14Z');
  const bolt = new Path2D('M.04 -.37L-.24 .07H-.03L-.12 .36 .27 -.14H.06L.2 -.37Z');
  const star = new Path2D('M0 -.34L.09 -.11 .33 -.1 .15 .05 .21 .3 0 .17 -.21 .3 -.15 .05 -.33 -.1 -.09 -.11Z');

  function stamp(path,color,x,y,size) {
    c.save(); c.translate(x,y); c.scale(size,size);
    c.fillStyle=color; c.fill(path); c.restore();
  }

  function arc(color,x,y,r,width,start=0,end=TAU) {
    c.beginPath(); c.arc(x,y,r,start,end);
    c.lineWidth=width; c.strokeStyle=color; c.stroke();
  }

  function football(x,y,size,angle,held) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(size,size);
    c.strokeStyle=held ? ink : cream; c.lineWidth=held ? .16 : .13; c.stroke(ballPath);
    c.fillStyle='#a23e1c'; c.fill(ballPath);
    oval(c,'#d9662d',-.08,-.09,.16,.29);
    box(c,cream,-.2,-.37,.4,.09); box(c,cream,-.2,.28,.4,.09);
    box(c,cream,-.032,-.2,.064,.4);
    for (let i=-1;i<=1;i++) box(c,cream,-.12,i*.14-.028,.24,.056);
    c.restore();
  }

  function landing(b) {
    const p=b.landing;
    if (!p.visible) return;
    const x=ox+p.x*scale, y=oy-p.y*scale, r=p.r*scale;
    const edge=b.t>.82 ? cream : mint;
    oval(c,'#04233570',x,y,r); arc(ink,x,y,r,5); arc(edge,x,y,r,2.5);
    arc('#061b32bd',x,y,r+5,5);
    arc(gold,x,y,r+5,4,-PI/2,TAU*(1-b.t)-PI/2);
    for (let i=0; i<4; i++) {
      const a=i*PI/2, dx=Math.cos(a), dy=Math.sin(a);
      line(c,edge,2,x+dx*(r-5),y+dy*(r-5),x+dx*(r+9),y+dy*(r+9));
    }
    oval(c,edge,x,y,2.5);
  }

  function looseOrFlying(b) {
    if (b.state==='held') return;
    const x=ox+b.x*scale, y=oy-b.y*scale;
    const size=Math.max(14,scale*(.95+b.z*.07));
    oval(c,'#04142688',x,y,size*.35,size*.21);
    const lift=b.z*scale*(b.state==='air' ? .47 : 1);
    if (b.state==='air' && b.z>1) {
      line(c,'#fff9',1.5,x,y-lift*.95,x,y-lift*.54);
    }
    football(x,y-lift,size,b.spin,false);
  }

  function marker(r,x,y,u) {
    const col=r.exhausted ? '#ff7655' : gold;
    oval(c,'#06214466',x,y,u*1.07);
    arc(ink,x,y,u*1.04,5);
    arc(col,x,y,u*1.04,2.6);
    if (r.immune>0) {
      const a=motion.matches ? 0 : clock*8;
      for (let i=0;i<3;i++) arc(mint,x,y,u*1.29,3,a+i*TAU/3,a+i*TAU/3+1.57);
    }
    stamp(dart,ink,x,y+u*1.45,u*1.65);
    stamp(dart,col,x,y+u*1.45,u*1.17);
    if (r.exhausted) stamp(bolt,'#ff7655',x,y+u*1.95,u*.95);
  }

  // Local -Y is the helmet end. Distance travelled drives each player's gait.
  const steps = Object.create(null);
  function player(a,team,hero,dt,face) {
    const x=ox+a.x*scale, y=oy-a.y*scale;
    if (x < -90 || x > w+90 || y < -90 || y > h+100) return;
    const type=a.type, state=a.state, heavy=type==='heavy', fast=type==='speedster';
    const locked=state==='block'||state==='blocked', dive=state==='lunge';
    const down=state==='prone'||state==='tackled', flat=down||dive;
    const stunned=state==='stunned', win=state==='celebrate';
    const unit=Math.max(11,scale)*(hero ? 1.13 : heavy ? 1.23 : fast ? .94 : 1);
    const main=team.primary, trim=team.secondary;
    const shell=type ? cream : main, pants=type ? '#ebf1e5' : trim;
    const stride=(steps[a.id]||0)+a.speed*dt*2.58;
    steps[a.id]=stride;
    const swing=flat||locked||stunned ? 0 : Math.sin(stride)*Math.min(1,a.speed/6);
    const pancake=a.proneKind === 'pancake';
    const hop=a.z+(win&&!motion.matches ? .4*Math.abs(Math.sin(clock*8)) : 0);
    let rot=PI/2-(face===undefined ? a.facing : face);
    if (state==='spin') rot+=TAU*a.actionTime/RB.TUNE.moves.spin.dur;
    if (state==='juke') rot+=a.jukeSide*.35;
    if (stunned) rot+=.33*Math.sin(clock*11);
    if (a.proneKind==='shed') rot+=PI*.5;
    if (a.proneKind==='pancake') rot+=PI;
    if (hero) marker(a,x,y,unit);
    oval(c,'#03132566',x+unit*(.11+hop*.22),y+unit*.23,unit*.74,unit*.48);

    c.save();
    c.translate(x,y-hop*unit*.74);
    c.rotate(rot);
    const size=unit*(1+hop*.17);
    c.scale(size*(fast ? .84 : 1),size*(state==='land' ? .68 : 1));
    if (dive) {
      c.fillStyle='#ff4e385e';
      c.beginPath(); c.moveTo(-.82,.5); c.lineTo(0,-2.8); c.lineTo(.82,.5); c.fill();
      stamp(dart,'#ff683d',0,-2.04,1.85);
      line(c,cream,.07,-.6,.51,-.6,1.64); line(c,cream,.07,.6,.51,.6,1.64);
    }
    if (down||stunned) c.globalAlpha=.73;
    if (down && a.proneKind==='miss') {
      line(c,'#d7e6b496',.09,-.36,.45,-.36,1.82);
      line(c,'#d7e6b496',.09,.36,.45,.36,1.82);
    }
    if (hero && (state==='sprint'||state==='juke')) {
      line(c,gold,.09,-.52,.52,-.52,1.52);
      line(c,cream,.06,.52,.52,.52,1.78);
    }
    c.lineCap='round';
    for (let side=-1; side<=1; side+=2) {
      const footX=side*(flat ? .33 : state==='hurdle' ? .49 : .23);
      const footY=flat ? 1.07 : state==='hurdle' ? .3 : .58+side*swing*.36;
      line(c,ink,.34,side*.2,.2,footX,footY);
      line(c,pants,.24,side*.2,.2,footX,footY);
      oval(c,ink,footX,footY,.17,.2);
      oval(c,cream,footX,footY+.035,.1,.075);
      const reach=win ? 1.04 : flat ? (pancake ? .97 : .52) : locked ? .49 : .65;
      const handX=side*reach;
      let handY=.05-side*swing*.44;
      if (win) handY=-.69;
      else if (flat) handY=pancake ? -.4 : -1.18;
      else if (locked) handY=-.73;
      else if (hero && a.hasBall && side>0) handY=-.16;
      line(c,ink,.33,side*.49,0,handX,handY);
      line(c,trim,.21,side*.49,0,handX,handY);
      oval(c,ink,handX,handY,.185); oval(c,shell,handX,handY,.13);
    }

    // Squared, ivory-edged road pads contrast with the rounded home uniform.
    const pad=heavy ? .79 : .65;
    c.beginPath(); c.roundRect(-pad,-.3,pad*2,.8,type ? .13 : .31);
    c.lineWidth=type ? .19 : .15; c.strokeStyle=ink; c.stroke();
    if (type) { c.lineWidth=.105; c.strokeStyle=cream; c.stroke(); }
    c.fillStyle=main; c.fill();
    for (let side=-1; side<=1; side+=2) {
      const dx=side*(pad-.14);
      line(c,trim,.105,dx,-.12,dx,.27);
      if (heavy||hero) line(c,trim,.06,dx-side*.14,-.12,dx-side*.14,.23);
    }
    if (unit*dpr>=15 && !down) {
      c.textAlign='center'; c.textBaseline='middle';
      c.font='900 .44px Arial';
      c.fillStyle=type ? cream : ink;
      c.fillText(hero ? '7' : digits[a.number],0,.314);
    }
    const hy=flat ? -.57 : -.365;
    oval(c,ink,0,hy,.46,.49);
    oval(c,shell,0,hy,.385,.42);
    box(c,type ? main : trim,-.083,hy-.39,.166,.77);
    oval(c,ink,0,hy-.25,.342,.138);
    line(c,hero ? mint : '#9fbac8',.051,-.23,hy-.28,.12,hy-.31);
    oval(c,'#ffffff94',-.185,hy+.1,.07,.113);
    if (hero&&a.hasBall) football(win ? 1 : .68,win ? -.7 : -.02,.83,.29,true);
    c.restore();

    if (stunned||a.proneKind==='pancake'||a.proneKind==='shed') {
      for (let i=0;i<3;i++) stamp(star,gold,x+Math.cos(clock*5+i*2.1)*unit*.62,y-unit*.93+i*2,unit*.52);
    } else if (type&&!down&&!locked&&!dive&&type!=='chaser') {
      const by=y-unit*1.24;
      oval(c,ink,x,by,unit*.43);
      if (heavy) {
        box(c,cream,x-unit*.23,by-unit*.21,unit*.46,unit*.15);
        box(c,cream,x-unit*.23,by+unit*.06,unit*.46,unit*.15);
      } else if (fast) stamp(bolt,gold,x,by,unit*.94);
      else if (type==='safety') stamp(star,cream,x,by,unit);
      else stamp(shield,mint,x,by,unit*.81);
    }
  }

  function lineup(s,f,dt) {
    for (let i=0;i<s.defenders.length;i++) {
      const a=s.defenders[i];
      if (a.state==='prone') player(a,f.away,false,dt);
    }
    for (let i=0;i<s.blockers.length;i++) {
      const a=s.blockers[i];
      if (a.state!=='block') player(a,f.home,false,dt);
    }
    for (let i=0;i<s.defenders.length;i++) {
      const a=s.defenders[i];
      if (a.state!=='blocked'&&a.state!=='prone') player(a,f.away,false,dt);
    }
    // Both actors slide in the same direction in the sim. Orient the pair
    // towards each other even when their shared velocity changes facing.
    for (let i=0;i<s.blocks.length;i++) {
      const pair=s.blocks[i], b=pair.b, d=pair.d;
      const a=Math.atan2(d.y-b.y,d.x-b.x);
      player(b,f.home,false,dt,a);
      player(d,f.away,false,dt,a+PI);
      const x=ox+(b.x+d.x)*.5*scale, y=oy-(b.y+d.y)*.5*scale;
      stamp(bolt,cream,x,y,scale*.9);
    }
    player(s.returner,f.home,true,dt);
  }


  // Fixed-size particle pool. Positions and velocities use world units.
  const bits=Array.from({length:160},()=>({life:0})), rand=RB.rng(3009);
  let cursor=0, cutDelay=0, lastFace=0;
  function spray(x,y,color,n,power,kind) {
    if (motion.matches) n=Math.ceil(n*.22);
    for (let i=0;i<n;i++) {
      const p=bits[cursor], a=rand()*TAU, v=power*(.35+rand()*.65);
      cursor=(cursor+1)%bits.length;
      p.x=x; p.y=y; p.vx=Math.cos(a)*v; p.vy=Math.sin(a)*v;
      p.color=color; p.kind=kind;
      p.life=p.ttl=kind==='confetti' ? 1.3+rand() : .2+rand()*.26;
      if (kind==='confetti') p.vy+=6;
    }
  }

  function onEvent(e,s) {
    if (s.attract) return;
    const x=e.x, y=e.y;
    switch (e.type) {
      case 'touchdown':
        for (let i=0;i<7;i++) spray(x,y,[cream,gold,mint,'#fb7547'][i%4],18,12,'confetti');
        break;
      case 'catch':
        if (e.clean) { spray(x,y,mint,14,8); spray(x,y,cream,1,0,'ring'); }
        break;
      case 'tackle':
        if (!motion.matches) shake=.22;
        spray(x,y,'#ff7841',18,8); spray(x,y,cream,1,0,'ring');
        break;
      case 'pancake': case 'breakTackle':
        spray(x,y,gold,16,8); spray(x,y,cream,1,0,'ring'); break;
      case 'blockStart': case 'shed': case 'land':
        spray(x,y,cream,8,5); break;
      case 'splash':
        spray(x,y,'#a5f7ff',16,7); spray(x,y,'#bcfcff',1,0,'ring'); break;
      case 'lungeMiss': case 'juke': case 'hurdle':
        spray(x,y,s.stage.weather==='snow' ? cream : '#c4d97d',12,5); break;
    }
  }

  function effects(s,dt) {
    const r=s.returner;
    cutDelay-=dt;
    if (cutDelay<=0 && r.speed>4 && Math.cos(lastFace-r.facing)<.88) {
      spray(r.x,r.y,s.stage.weather==='snow' ? cream : '#c4d97d',6,4);
      cutDelay=.14;
    }
    if (cutDelay<=0) lastFace=r.facing;
    for (let i=0;i<bits.length;i++) {
      const p=bits[i];
      if (p.life<=0) continue;
      p.life-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt;
      const x=ox+p.x*scale, y=oy-p.y*scale;
      c.globalAlpha=clamp(p.life/p.ttl*1.7,0,1);
      if (p.kind==='ring') arc(p.color,x,y,(1-p.life/p.ttl)*scale*2.6,2.5);
      else if (p.kind==='confetti') {
        p.vy-=12*dt;
        box(c,p.color,x,y,Math.cos(p.life*14)*6,6);
      } else line(c,p.color,2,x,y,x-p.vx*.7,y+p.vy*.7);
    }
    c.globalAlpha=1;
  }

  const weatherBits=Array.from({length:380},()=>({x:rand(),y:rand(),rate:rand()+.55}));
  const wrap=(n,m)=>((n%m)+m)%m;
  function atmosphere(stage) {
    const wx=stage.weather;
    if (wx==='clear'||wx==='night') return;
    const t=motion.matches ? 0 : clock;
    const count=Math.min(weatherBits.length,w*h/(wx==='wind' ? 15500 : 3900));
    const wind=stage.wind;
    for (let i=0;i<count;i++) {
      const p=weatherBits[i], v=t*p.rate;
      const x=p.x*w, y=p.y*h;
      if (wx==='snow') {
        oval(c,'#fffC',wrap(x+Math.cos(v)*18,w),wrap(y+v*44,h),p.rate*1.45);
      } else if (wx==='rain') {
        const xx=wrap(x-v*115,w), yy=wrap(y+v*628,h);
        line(c,'#bfe7ff70',1,xx,yy,xx-2.4,yy+13);
      } else {
        const xx=wrap(x+v*wind.x*55,w), yy=wrap(y-v*wind.y*55,h);
        if (i%3) line(c,'#fff9cb56',1.5,xx,yy,xx-wind.x*8,yy+wind.y*8);
        else line(c,'#f2b947',3,xx,yy,xx+wind.x,yy-wind.y);
      }
    }
    if (wx==='wind') {
      c.save();
      c.translate(36,Math.min(h*.39,194));
      oval(c,'#06172dd9',0,0,22);
      c.rotate(Math.atan2(-wind.y,wind.x)+PI/2);
      stamp(dart,cream,0,-6,34); stamp(dart,gold,0,6,34);
      c.restore();
    }
  }

  function init(el) {
    canvas=el;
    c=canvas.getContext('2d',{alpha:false});
    poster=document.getElementById('poster');
    resize();
  }

  function resize() {
    const ratio=Math.min(2,window.devicePixelRatio||1);
    if (w===canvas.clientWidth&&h===canvas.clientHeight&&ratio===dpr) return;
    w=canvas.clientWidth; h=canvas.clientHeight; dpr=ratio;
    canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
    c.setTransform(dpr,0,0,dpr,0,0);
    snap=true;
    if (poster) paintPoster();
  }

  function reset(s) {
    snap=true; shake=clock=cutDelay=0; lastFace=s.returner.facing;
    for (let i=0;i<bits.length;i++) bits[i].life=0;
    for (const id in steps) steps[id]=0;
  }

  function draw(s,f) {
    if (!s || !w || !h || (f.paused && !snap)) return;
    const dt=f.paused ? 0 : f.dt;
    clock+=dt;
    camera(s,dt);
    stadium(s,f);
    const demo=f.mode==='attract';
    if (!demo) landing(s.ball);
    lineup(s,f,dt);
    looseOrFlying(s.ball);
    if (!demo) { effects(s,dt); atmosphere(s.stage); }
  }

  RB.Render={init,resize,reset,onEvent,draw};
})(globalThis.RB = globalThis.RB || {});
