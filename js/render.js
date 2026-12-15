/* Runback • classic-script renderer. All surfaces are local, including the
 * one-time title illustration. World coordinates are in yards, +y upfield. */
(function (RB) {
  'use strict';

  const F = RB.FIELD, W = F.width, L = F.length, E = F.endzone;
  const PI = Math.PI, TAU = PI * 2;
  const ink = '#071629', cream = '#fff7db', gold = '#ffbe28', mint = '#70ffe1';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let canvas, c, poster, w, h, dpr, cx, cy, horizon, mid, focal, altitude, pull, snap, shake, clock;
  const field = document.createElement('canvas');
  let cachedStage, density, sky, vignette, radarTop;
  const stands = document.createElement('canvas');
  const lamps = document.createElement('canvas');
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
  // Long lines and the boundary are drawn separately to keep distant paint crisp.
  const apron = 2, back = L + E + 8, wall = 8;
  function buildField(stage, home, away, px) {
    cachedStage = stage;
    density = px;
    field.width = Math.ceil((W + 2*apron) * px);
    field.height = Math.ceil((L + 2*(E+apron)) * px);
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
      g.font = '5.8px Impact, "Arial Black", sans-serif';
      const name = team.name.toUpperCase();
      g.scale((W-13)/g.measureText(name).width,1.18);
      g.fillStyle = '#040e22a6'; g.fillText(name,0,.25);
      g.fillStyle = end ? gold : cream; g.fillText(name,0,0);
      g.restore();
    }

    // Turf fibres and snow clumps are seeded independently of the simulation.
    for (let i=0; i<77000; i++) {
      const x=rand()*W, y=rand()*(L+2*E)-E;
      const color = rand()<.52 ? '#071a3219' : '#fcffd71c';
      box(g,color,x,y,.025+rand()*.075,.04+rand()*.19);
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
          g.font = '3.3px Impact, "Arial Black", sans-serif';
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
      for (let y=-2; y<L+10; y+=22) {
        for (const x of [6,W-6]) {
          const pool=g.createRadialGradient(x,y,1,x,y,24);
          pool.addColorStop(0,'#afffae61'); pool.addColorStop(1,'#93ffe600');
          box(g,pool,x-24,y-24,48,48);
        }
      }
    }
    for (const z of stage.zones) paintZone(g,z,rand);
    buildBowl(stage,away,rand);
    buildKit(home,away);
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

  // Fixed-heading, off-axis pinhole. Every point at a given y shares a scale.
  // Lens shift leaves the skyline above the play without tilting the uprights.
  const unit = y => focal / (y - cy);
  const X = (x,k) => mid + (x-cx)*k;
  const Y = (k,z=0) => horizon + (altitude-z)*k;

  function camera(s,dt,demo) {
    const r=s.returner, b=s.ball, target=b.state==='loose' ? b : b.landing;
    const kick=s.phase==='ready'||s.phase==='kick';
    const dx=kick ? target.x-r.x : 0, dy=kick ? target.y-r.y : 0;
    const narrow=clamp((1.15-w/h)*1.55,0,1);
    const follow=.48-.068*narrow-clamp(740-h,0,125)*narrow*.00036;
    const ease=snap ? 1 : 1-Math.exp(-dt*(demo ? 3 : 9));
    focal=h*(.985-.255*narrow);
    mid=w*.5;
    horizon=h*(h<520 ? .24 : .205);
    const approach=kick && !motion.matches ? clamp((.9-b.t)*2,0,1) : 0;
    // Both the receiver and the target (including the ring) must fit, even
    // when the user runs away from a wind-blown kick on a narrow phone.
    const fit=Math.max((Math.abs(dx)+6)*focal/w,Math.abs(dy)*1.32+8);
    const distance=Math.max(21.5+approach*3+(demo ? 4 : 0),fit);
    pull=snap ? distance : Math.max(fit,pull+(distance-pull)*ease);
    altitude=follow*h*pull/focal;
    const edge=Math.min(W/2, .19*w*pull/focal);
    const focusX=r.x+dx*.5, focusY=clamp(r.y+dy*.5,-E,L);
    const tx=clamp(focusX,edge,W-edge);
    const ty=focusY-pull;
    cx=snap ? tx : cx+(tx-cx)*ease;
    cy=snap ? ty : cy+(ty-cy)*ease;
    if (kick) {
      cy=Math.min(cy,Math.min(r.y,target.y)-pull*.72,focusY-fit);
      const roomR=w*.5/unit(r.y)-2.1, roomB=w*.5/unit(target.y)-2.5;
      cx=clamp(cx,Math.max(r.x-roomR,target.x-roomB),Math.min(r.x+roomR,target.x+roomB));
    }
    if (shake>0 && !motion.matches) {
      mid+=Math.sin(clock*143)*shake*27;
      horizon+=Math.cos(clock*112)*shake*19;
    }
    snap=false;
    shake=Math.max(0,shake-dt);
  }

  // Horizontal surfaces and vertical ribbons use the same two depth samples.
  function quad(color,x0,y0,x1,y1,x2,y2,x3,y3) {
    c.beginPath();
    c.moveTo(x0,y0); c.lineTo(x1,y1); c.lineTo(x2,y2); c.lineTo(x3,y3);
    c.closePath(); c.fillStyle=color; c.fill();
  }

  function slab(color,x0,x1,y0,y1,z=0) {
    const a=unit(y0), b=unit(y1), v=Y(a,z), t=Y(b,z);
    quad(color,X(x0,a),v,X(x1,a),v,X(x1,b),t,X(x0,b),t);
  }

  function ribbon(color,x,y0,y1,z0,z1) {
    const a=unit(y0), b=unit(y1), u=X(x,a), v=X(x,b);
    quad(color,u,Y(a,z0),v,Y(b,z0),v,Y(b,z1),u,Y(a,z1));
  }

  // The conic of an ellipse on the grass, including its off-axis shear.
  function disc(color,x,y,rx,ry,width=0,start=0,end=TAU,z=0) {
    const d=y-cy;
    if (d<=ry || ry<=0 || rx<=0) return;
    const n=d*d-ry*ry, k=focal*d/n, v=(altitude-z)*focal*ry/n;
    c.save();
    c.translate(X(x,k),Y(k,z));
    c.transform(1,0,(x-cx)/(altitude-z),1,0,0);
    c.beginPath();
    c.ellipse(0,0,focal*rx/Math.sqrt(n),v,0,start,end);
    if (width) { c.lineWidth=width; c.strokeStyle=color; c.stroke(); }
    else { c.fillStyle=color; c.fill(); }
    c.restore();
  }

  function turf(stage) {
    const snow=stage.weather==='snow';
    const near=Math.max(-E,cy+focal*altitude/(h+12-horizon));
    const far=L+E;
    // Inverse map short scanlines, snapped to device pixels so there are no
    // cracks. Crop horizontally before blitting on software canvases.
    const first=Math.round(Y(unit(far))*dpr);
    const last=Math.min(canvas.height, Math.round(Y(unit(near))*dpr));
    const step=Math.max(1,Math.round(1.5*dpr));
    const depth=focal*altitude;
    let sy=(far+apron-cy-depth/(first/dpr-horizon))*density;
    for (let i=first;i<last;i+=step) {
      const j=Math.min(i+step,last), y=i/dpr, bottom=j/dpr;
      const k=((y+bottom)*.5-horizon)/altitude;
      const next=(far+apron-cy-depth/(bottom-horizon))*density;
      const a=Math.max(-apron,cx-mid/k), b=Math.min(W+apron,cx+(w-mid)/k);
      c.drawImage(field,(a+apron)*density,sy,(b-a)*density,next-sy,
        X(a,k),y,(b-a)*k,bottom-y);
      sy=next;
    }
    const paint=snow ? '#fff' : '#f5ffe2dc';
    for (let y=0;y<=L;y+=5) {
      if (y<near-.3) continue;
      const k=unit(y), v=Y(k);
      const thick=y===0||y===L ? .36 : y%10===0 ? .125 : .086;
      const t=Math.max(.85,thick*k*k*altitude/focal);
      if (snow) box(c,'#25527e7a',X(0,k),v-t*.5,W*k,t+1.2);
      box(c,paint,X(0,k),v-t*.5,W*k,t);
    }
    slab(cream,-.65,W+.65,far-.16,far+.36);
    if (near<=-E+.25) slab(cream,-.65,W+.65,-E-.32,-E+.17);
    for (let side=0;side<2;side++) {
      const x=side*W, n=side ? 1 : -1;
      slab(ink,x+n*.6,x+n*.77,near,far);
      slab('#fffbe8',x,x+n*.62,near,far);
      slab('#fff9',x+n*2,x+n*2.08,near,far);
      const start=Math.max(near,Math.floor(cy+focal*Math.abs(x+n*1.36-cx)/(mid+8)));
      for (let y=Math.ceil(start/2)*2;y<far;y+=2) {
        slab('#e2e5d399',x+n*1.36,x+n*1.47,y,y+1);
      }
    }
  }

  // A long elevation of two decks. The front and both sides sample this
  // same cache. Stairs break the crowd into sections and a lit fascia runs
  // between the decks.
  const deck=13, densityDeck=16, span=154;
  function buildBowl(stage,team,rng) {
    const night=stage.weather==='night', snow=stage.weather==='snow';
    const colors={
      clear:['#247aab','#93e5de','#fff2bb'], rain:['#1d3858','#578099','#abced2'],
      wind:['#336da6','#73cddd','#ffdfa5'], night:['#020b20','#0a2452','#58538d'],
      snow:['#6b8bb1','#cfebee','#fff6e3']
    }[stage.weather];
    sky=c.createLinearGradient(0,0,0,h*.33);
    sky.addColorStop(0,colors[0]); sky.addColorStop(.63,colors[1]); sky.addColorStop(1,colors[2]);
    vignette=c.createLinearGradient(0,h*.72,0,h);
    vignette.addColorStop(0,'#04172900'); vignette.addColorStop(1,'#04172948');
    stands.width=densityDeck*span; stands.height=densityDeck*deck;
    const g=stands.getContext('2d'), sw=stands.width, sh=stands.height;
    box(g,ink,0,0,sw,sh);
    const fans=[team.primary,team.primary,team.secondary,'#183150','#2e5979','#6695aa','#c59467','#b7c4c9','#0b1c36'];
    for (let row=0;row<18;row++) {
      const y=9+row*8+(row>7 ? 21 : 0);
      box(g,'#284262',0,y,sw,2);
      for (let i=0;i<sw;i+=7) {
        if ((i+row*2)%224<16) { box(g,'#507587',i,y-3,7,6); continue; }
        if (rng()<.07) continue;
        const x=i+rng()*3, top=y-rng()*3;
        box(g,fans[Math.floor(rng()*fans.length)],x,top,6,6);
        box(g,rng()<.57 ? '#dda17a' : '#835154',x+1,top-3,4,4);
        box(g,rng()<.8 ? '#162942' : cream,x,top-4,5,2);
        if (rng()<.12) box(g,'#fdf0c3',x+4,top-4,2,6);
      }
    }
    box(g,night ? '#08123c87' : '#112c4a76',0,0,sw,sh);
    box(g,snow ? cream : '#5381a4',0,0,sw,3);
    box(g,ink,0,70,sw,18);
    box(g,team.primary,0,71,sw,10);
    box(g,team.secondary,0,81,sw,2);
    box(g,'#0b2038',0,174,sw,sh-174);
    box(g,'#acc5ce',0,174,sw,3);
    box(g,team.primary,0,178,sw,4);
    for (let x=0;x<sw;x+=112) {
      box(g,'#ffedbb',x,73,70,2);
      box(g,'#ffffff7a',x,77,96,2);
      box(g,'#284869',x,184,109,22);
      box(g,'#091c34',x,184,104,20);
      g.save(); g.translate(x+11,200); g.transform(1,0,-.24,1,0,0);
      g.fillStyle=cream; g.font='16px Impact, Arial Black, sans-serif';
      g.fillText('RUN',0,0,27); g.fillStyle=gold; g.fillText('BACK',27,0,33);
      for (let i=0;i<3;i++) box(g,mint,68+i*7,-12,4,12);
      g.restore();
    }
    lamps.width=360; lamps.height=240;
    const l=lamps.getContext('2d');
    box(l,ink,85,85,190,70);
    for (let j=0;j<3;j++) for (let i=0;i<9;i++) {
      box(l,night ? '#fff' : '#cbdbe1',92+i*20,92+j*20,16,16);
    }
    if (night) {
      const halo=l.createRadialGradient(180,120,28,180,120,119);
      halo.addColorStop(0,'#fffcefc9'); halo.addColorStop(.5,'#94edff60'); halo.addColorStop(1,'#70a5ff00');
      box(l,halo,0,0,360,240);
    }
  }

  function tower(x,y) {
    const k=unit(y), u=X(x,k), v=Y(k,16.6);
    if (u<-9*k||u>w+9*k||v<-5*k) return;
    line(c,ink,.49*k,u,v,u,Y(k,11));
    line(c,'#6a8699',.15*k,u-.1*k,v,u-.1*k,Y(k,11));
    c.drawImage(lamps,u-7.5*k,v-5*k,15*k,10*k);
  }

  function bowl(stage) {
    const night=stage.weather==='night', a=unit(back);
    box(c,sky,0,0,w,Y(a)+2);
    box(c,stage.weather==='snow' ? '#608893' : night ? '#17383e' : '#205548',0,Y(a),w,h);
    // Graphic layers of cloud and the silhouettes beyond the roof.
    for (let i=-2;i<9;i++) {
      const x=i*h*.29-cx*h*.003, y=horizon-h*(.025+.021*(i*i%5));
      if (night) {
        oval(c,'#d3eeffae',x,y,1.2);
        oval(c,'#ffffff94',x+h*.09,y*.64,1);
      } else {
        quad('#fffce637',x,y,x+h*.16,y-h*.017,x+h*.29,y-h*.014,x+h*.36,y);
        quad('#fffce652',x+h*.015,y+5,x+h*.095,y+2,x+h*.19,y+2,x+h*.14,y+5);
      }
    }
    const left=X(-wall,a), right=X(W+wall,a), roof=Y(a,deck);
    c.drawImage(stands,0,0,(W+wall*2)*densityDeck,stands.height,left-1,roof,right-left+2,deck*a+1);
    for (let side=0;side<2;side++) {
      const x=side ? W+wall : -wall;
      const start=Math.round(X(x,a)*dpr), step=Math.round(2.5*dpr);
      const limit=canvas.width, offset=x-cx;
      // A vertical slice per column group. Invert x to find distance along
      // the wall, just as we invert screen y to sample the grass.
      let i=side ? Math.max(0,start) : 0;
      const end=side ? limit : Math.min(limit,start);
      while (i<end) {
        const j=Math.min(i+step,end), u=i/dpr, v=j/dpr;
        const k=((u+v)*.5-mid)/offset;
        const y0=cy+focal*offset/(u-mid), y1=cy+focal*offset/(v-mid);
        const sample=side ? span-32-y0 : y0+32;
        c.drawImage(stands,sample*densityDeck,0,
          Math.abs(y1-y0)*densityDeck,stands.height,u,Y(k,deck),v-u,k*deck+1);
        i=j;
      }
      const close=cy+focal*Math.abs(offset)/Math.max(w*.5+10,1);
      if (close<back) {
        ribbon('#10253e',x,close,back,deck-.2,deck+.28);
        ribbon('#87a9b8',x,close,back,deck,deck+.11);
        ribbon('#bfcbd2',x,close,back,1.88,2.02);
      }
      for (let y=back-28;y>cy+6;y-=46) tower(x,y);
    }
    tower(W*.19,back); tower(W*.81,back);
    // Venue lettering on the press box, between the light banks.
    const u=X(W/2,a), v=Y(a,15.8);
    box(c,ink,u-7*a,v,14*a,4.1*a);
    box(c,stage.team.primary,u-6.7*a,v+.28*a,13.4*a,3.48*a);
    box(c,gold,u-6.7*a,v+3.55*a,13.4*a,.2*a);
    c.fillStyle=cream; c.textAlign='center'; c.textBaseline='middle';
    c.font='48px Impact, Arial Black, sans-serif';
    c.save(); c.translate(u,v+2*a); c.scale(a/22,a/22);
    c.fillText(stage.team.venue.toUpperCase(),0,0,270); c.restore();
  }

  function furniture(f) {
    // Sideline seats, coolers and upright yard markers.
    const near=cy+focal*(altitude-2)/(h-horizon);
    for (let side=0;side<2;side++) {
      const x=side*W, n=side ? 1 : -1, team=side ? f.away : f.home;
      for (let y=L;y>near-8&&y>=0;y-=10) {
        const k=unit(y);
        if (k>0 && y>near && Math.abs(X(x+n*1.33,k)-mid)<mid+k) {
          const u=X(x+n*1.33,k), v=Y(k);
          box(c,ink,u-.5*k,v-.87*k,k,.87*k);
          box(c,'#ff762b',u-.5*k,v-.87*k,k,.16*k);
          c.save(); c.translate(u,v-.3*k); c.scale(k/40,k/40);
          c.fillStyle=cream; c.font='bold 22px Arial';
          c.fillText(digits[Math.min(y,L-y)],0,0); c.restore();
        }
        const j=Math.max(near,y-3), end=y+3;
        if (j>=end || X(x+n*3,unit(end))*(side ? 1 : -1)>(side ? w : 0)) continue;
        slab('#06172a5c',x+n*3.6,x+n*5,j,end);
        ribbon('#12283b',x+n*4.65,j,end,.4,1.22);
        ribbon(team.primary,x+n*4.65,j,end,.8,1.1);
        slab('#dbe4db',x+n*3.8,x+n*4.7,j,end,.55);
        ribbon('#42576b',x+n*3.8,j,end,.3,.55);
        const u=X(x+n*3.4,unit(end)), v=Y(unit(end)), size=unit(end);
        box(c,'#be4222',u-.52*size,v-size,size,size);
        box(c,cream,u-.55*size,v-size,1.1*size,.2*size);
      }
      for (let y=-E;y<=L+E;y+=y===0 ? L : E) {
        if (y<near) continue;
        const k=unit(y), u=X(x+n*.2,k), v=Y(k);
        box(c,'#ba351b',u-.13*k,v-.68*k,.26*k,.68*k);
        box(c,'#ff7528',u-.13*k,v-.68*k,.17*k,.62*k);
        box(c,cream,u-.13*k,v-.68*k,.26*k,.08*k);
      }
    }
    const k=unit(L+E), u=X(W/2,k), v=Y(k,3.3), span=3.12*k;
    for (let i=0;i<2;i++) {
      const col=i ? '#ffdc3f' : '#60321c', width=Math.max(i ? 1.35 : 2.5,k*(i ? .18 : .27));
      line(c,col,width,u,v,u,Y(k));
      line(c,col,width,u-span,v,u+span,v);
      line(c,col,width,u-span,v,u-span,Y(k,12.8));
      line(c,col,width,u+span,v,u+span,Y(k,12.8));
    }
    box(c,ink,u-.34*k,Y(k,1.9),.68*k,1.9*k);
    box(c,f.away.primary,u-.26*k,Y(k,1.8),.52*k,1.8*k);
    box(c,cream,u-.26*k,Y(k,1.64),.52*k,.17*k);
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
    if (!p.visible && b.state!=='tee') return;
    const x=p.x, y=p.y, r=p.r, k=unit(y), edge=b.t>.82 ? cream : mint;
    disc('#04233570',x,y,r,r);
    disc(ink,x,y,r,r,5); disc(edge,x,y,r,r,2.5);
    const outer=r+6/k;
    disc('#061b32bd',x,y,outer,outer,5);
    disc(gold,x,y,outer,outer,4,-PI/2,TAU*(1-b.t)-PI/2);
    for (let i=-1;i<=1;i+=2) {
      line(c,edge,2,X(x+i*(r-.24),k),Y(k),X(x+i*(r+.42),k),Y(k));
      const a=unit(y+i*(r-.32)), v=unit(y+i*(r+.62));
      line(c,edge,2,X(x,a),Y(a),X(x,v),Y(v));
    }
    oval(c,edge,X(x,k),Y(k),2.5);
  }

  function looseOrFlying(b) {
    if (b.state==='held') return;
    const k=unit(b.y), x=X(b.x,k), y=Y(k,b.z+.38);
    const size=b.state==='air' ? 11+k*.64 : Math.max(11,k*.85);
    if (b.state==='air' && b.z>1) {
      line(c,'#fff9',1.5,x,y+size*.6,x,Y(k,b.z*.72));
      oval(c,'#06172cb8',x,y,size*.77);
    }
    football(x,y,size,b.spin,false);
  }

  function marker(r) {
    const x=r.x, y=r.y, k=unit(y), u=X(x,k), v=Y(k);
    const col=r.exhausted ? '#ff7655' : gold;
    disc('#06214466',x,y,1.14,1.14);
    disc(ink,x,y,1.1,1.1,5);
    disc(col,x,y,1.1,1.1,2.8);
    if (r.immune>0) {
      const a=motion.matches ? 0 : clock*8;
      for (let i=0;i<3;i++) disc(mint,x,y,1.33,1.33,3,a+i*TAU/3,a+i*TAU/3+1.57);
    }
    const behind=unit(y-1.59);
    stamp(dart,ink,X(x,behind),Y(behind),k*1.13);
    stamp(dart,col,X(x,behind),Y(behind),k*.78);
    if (r.exhausted) stamp(bolt,'#ff7655',u,v-k*3,k*.82);
    if (r.state==='juke'||r.state==='sprint') {
      for (let i=-1;i<=1;i+=2) {
        const fx=x+i*.44, ax=Math.cos(r.facing), ay=Math.sin(r.facing);
        const j=unit(y-ay*1.85);
        line(c,i>0 ? cream : gold,2,X(fx,k),v,X(fx-ax*1.85,j),Y(j));
      }
    }
  }

  // Reuse a small joint buffer. In local coordinates +x is the player's
  // right, +y forward, +z up. Diving rotates the whole skeleton onto the turf.
  const steps=Object.create(null), order=[];
  const joints=Array.from({length:20},()=>({x:0,y:0,depth:0}));
  let fx,fy,skew,slope,drop,lean,flat,lift,stretch;
  function joint(i,x,y,z) {
    const p=joints[i];
    if (flat) {
      const forward=z-1;
      z=.3-y*.45+lift;
      y=forward;
    } else {
      x+=lean*z;
      z=z*stretch+lift;
    }
    p.depth=y*fy-x*fx;
    const ratio=1/(1+p.depth*drop);
    p.x=(x*fy+y*fx-skew*p.depth)*ratio;
    p.y=(-z-slope*p.depth)*ratio;
    return p;
  }

  function limb(a,b,color,size) {
    line(c,ink,size+.091,a.x,a.y,b.x,b.y);
    line(c,color,size,a.x,a.y,b.x,b.y);
  }

  // At a distance the seam and cuff are subpixel. Stroke one silhouette
  // per limb, then add the uniform colours and cleat or glove.
  function bend(a,b,d,width) {
    c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(b.x,b.y); c.lineTo(d.x,d.y);
    c.lineWidth=width; c.strokeStyle=ink; c.stroke();
  }

  function leg(i,pants,trim,small) {
    const hip=joints[i], knee=joints[i+1], ankle=joints[i+2], toe=joints[i+3];
    if (small) {
      bend(hip,knee,ankle,.278);
      line(c,'#c8d7d7',.16,knee.x,knee.y,ankle.x,ankle.y);
      line(c,pants,.213,hip.x,hip.y,knee.x,knee.y);
      line(c,ink,.19,ankle.x,ankle.y,toe.x,toe.y);
      return;
    }
    limb(knee,ankle,'#c8d7d7',.143);
    limb(hip,knee,pants,.248);
    line(c,trim,.048,hip.x-.055,hip.y,knee.x-.055,knee.y);
    line(c,ink,.221,ankle.x,ankle.y,toe.x,toe.y);
    line(c,cream,.047,ankle.x-.062,ankle.y+.04,toe.x+.045,toe.y+.04);
  }

  function arm(i,trim,away,hero,heavy,small) {
    const p=joints[i], elbow=joints[i+1], hand=joints[i+2];
    if (small) {
      bend(p,elbow,hand,.28);
      c.strokeStyle='#92503d'; c.lineWidth=.17; c.stroke();
      oval(c,trim,hand.x,hand.y,.103);
    } else {
      limb(p,elbow,hero ? '#b35129' : '#69383b',.19);
      limb(elbow,hand,hero ? '#cd6635' : '#92503d',.17);
      line(c,cream,.186,hand.x,hand.y,elbow.x*.39+hand.x*.61,elbow.y*.39+hand.y*.61);
      oval(c,ink,hand.x,hand.y,.148,.142);
      oval(c,hero ? gold : trim,hand.x,hand.y-.018,.103,.098);
    }
    const column=hero ? 3 : heavy ? 2 : away ? 1 : 0;
    c.drawImage(kit,column*64,128,64,64,p.x-.5,p.y-.5,1,1);
  }

  // Bake rigid details once per matchup. Limbs, torsos and the returner's
  // helmet stay continuous, even while the runner spins.
  const kit=document.createElement('canvas');
  function buildKit(home,away) {
    kit.width=32*64; kit.height=3*64;
    const g=kit.getContext('2d');
    g.lineCap='round'; g.lineJoin='round';
    for (let i=0;i<32;i++) {
      const angle=i*TAU/32;
      for (let row=0;row<2;row++) {
        const team=row ? away : home;
        g.setTransform(64,0,0,64,i*64+32,row*64+32);
        paintHelmet(g,team.primary,team.secondary,false,row,-Math.sin(angle),Math.cos(angle));
      }
    }
    for (let i=0;i<4;i++) {
      const team=i===1||i===2 ? away : home;
      g.setTransform(64,0,0,64,i*64+32,160);
      paintPad(g,i===3 ? team.secondary : team.primary,i===3 ? gold : team.secondary,team===away,i===2);
    }
  }

  function paintPad(c,main,trim,away,heavy) {
    const size=heavy ? .276 : .204;
    c.beginPath();
    c.roundRect(-size,-.21,size*2,.442,away ? .064 : .16);
    c.lineWidth=away ? .14 : .09; c.strokeStyle=ink; c.stroke();
    if (away) { c.lineWidth=.075; c.strokeStyle=cream; c.stroke(); }
    c.fillStyle=main; c.fill();
    line(c,trim,.069,-size*.73,.063,size*.73,.063);
    line(c,'#ffffff6b',.043,-size*.63,-.124,size*.36,-.16);
  }

  function paintHelmet(c,main,trim,hero,away,front,side) {
    const shell=hero ? gold : away ? cream : trim;
    const stripe=hero ? ink : main;
    // Domed shell, crown stripe, rubber bumper, smoked visor and cage.
    oval(c,ink,0,0,.381,.38);
    oval(c,shell,0,-.025,.329,.316);
    c.beginPath(); c.moveTo(-.32,.006); c.quadraticCurveTo(.09,.25,.322,-.067);
    c.quadraticCurveTo(.268,.295,0,.294); c.quadraticCurveTo(-.27,.28,-.32,.006);
    c.fillStyle='#12183246'; c.fill();
    const crown=side*.195;
    c.beginPath(); c.moveTo(-.06,-.33);
    c.quadraticCurveTo(crown,-.18,crown-.067,.263-.17*Math.abs(side));
    c.lineTo(crown+.063,.263-.17*Math.abs(side));
    c.quadraticCurveTo(crown+.063,-.18,.055,-.33);
    c.fillStyle=stripe; c.fill();
    line(c,'#ffffffbe',.044,-.245,-.19,-.135,-.262);
    if (front>-.52) {
      const edge=side*.222, width=.29-.117*Math.abs(side), v=.063-.08*front;
      oval(c,ink,edge,v,width+.028,.149);
      oval(c,hero ? '#087390' : '#193958',edge,v-.027,width*.89,.078);
      line(c,hero ? mint : '#a0d4e3',.039,edge-width*.68,v-.04,edge+width*.54,v-.078);
      const left=edge-width*.88, right=edge+width*.88;
      line(c,ink,.107,left,v+.116,left+.03,v+.263);
      line(c,ink,.107,right,v+.116,right-.03,v+.263);
      line(c,ink,.115,left+.03,v+.263,right-.03,v+.263);
      line(c,'#cad7d8',.038,left,v+.12,right,v+.12);
      line(c,'#cad7d8',.04,left,v+.12,left+.03,v+.26);
      line(c,'#cad7d8',.04,right,v+.12,right-.03,v+.26);
      line(c,'#cad7d8',.038,left+.03,v+.26,right-.03,v+.26);
    } else {
      box(c,ink,-.144,.203,.288,.105);
      box(c,cream,-.108,.226,.216,.042);
    }
    if (Math.abs(side)>.38) {
      oval(c,ink,-side*.126,.084,.079);
      oval(c,shell,-side*.126,.084,.035);
    }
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

  function player(a,team,hero,face) {
    const k=unit(a.y), x=X(a.x,k), y=Y(k);
    const state=a.state, type=a.type, heavy=type==='heavy', fast=type==='speedster';
    const dive=state==='lunge', down=state==='prone'||state==='tackled';
    const stunned=state==='stunned', locked=state==='block'||state==='blocked';
    const win=state==='celebrate', jump=state==='hurdle', pancake=a.proneKind==='pancake';
    const main=hero ? team.secondary : team.primary, trim=hero ? gold : team.secondary;
    const size=k*(hero ? 1.2 : heavy ? 1.21 : fast ? .98 : 1.06);
    flat=dive||down;
    if (state==='spin') face+=TAU*a.actionTime/RB.TUNE.moves.spin.dur;
    if (stunned) face+=.42*Math.sin(clock*10);
    if (a.proneKind==='shed') face+=PI*.5;
    if (pancake) face+=PI;
    fx=Math.cos(face); fy=Math.sin(face);
    skew=(a.x-cx)/(a.y-cy); slope=(altitude-a.z)/(a.y-cy); drop=size/focal;
    const speed=clamp(a.speed/RB.TUNE.returner.run,0,1);
    const gait=flat||locked||stunned||win ? 0 : speed;
    const swing=Math.sin(steps[a.id])*gait;
    const bounce=Math.abs(Math.cos(steps[a.id]))*gait*.069;
    const crouch=locked||state==='land'||stunned||a.exhausted;
    const hop=win&&!motion.matches ? .48*Math.abs(Math.sin(clock*8)) : 0;
    lean=state==='juke' ? a.jukeSide*.26 : stunned ? Math.cos(clock*9)*.14 : 0;
    stretch=state==='land' ? .64 : crouch ? .83 : 1;
    lift=dive ? .38 : 0;
    const spread=heavy ? .51 : fast ? .316 : .391;
    const drive=flat ? 0 : locked ? .32 : win ? 0 : .085+gait*.24;
    const waist=joint(14,0,0,.935+bounce);
    const neck=joint(15,0,drive,1.558+bounce);
    const head=joint(16,0,drive*1.37,1.953+bounce-(a.exhausted ? .15 : 0));
    for (let i=0;i<2;i++) {
      const n=i*2-1, stride=n*swing, j=i*7;
      const foot=flat ? .268 : locked ? .363 : .197;
      const up=jump ? (i ? .62 : .28) : .09+Math.max(0,-stride)*.395;
      const fwd=jump ? (i ? .49 : -.54) : stride*.485-(locked ? .28 : 0);
      joint(j,n*.156,0,.898+bounce);
      joint(j+1,n*(jump ? .365 : foot),flat ? 0 : .135+stride*.32,jump ? 1.04 : .514+Math.max(0,stride)*.26);
      joint(j+2,n*foot,fwd,up);
      joint(j+3,n*foot,flat ? .012 : fwd+.148,up-.025);
      joint(j+4,n*spread,drive,1.495+bounce);
      joint(j+5,n*(flat ? .55 : spread+.122),flat ? .02 : drive-stride*.37,win ? 1.855 : flat||locked ? 1.63 : 1.121+bounce);
      const carry=i&&hero&&a.hasBall;
      const reach=win ? .74 : pancake ? 1.06 : flat ? .46 : locked ? .32 : carry ? .548 : spread+.103;
      const hy=flat ? 0 : locked ? .875 : carry ? drive+.045 : drive+.237-stride*.48;
      const hz=win ? 2.31 : flat ? (pancake ? 1.37 : a.proneKind==='tackle' ? 1.91 : 2.422) :
        locked ? 1.52 : carry ? 1.04 : 1.187-stride*.29;
      joint(j+6,n*reach,hy,hz+bounce);
    }
    if (dive||a.proneKind==='miss') {
      const front=unit(a.y+fy*1.68), trail=unit(a.y-fy*1.9);
      if (dive) {
        quad('#ff50258c',x-fy*k,y-fx*k*slope,X(a.x+fx*1.68,front),Y(front),
          x+fy*k,y+fx*k*slope,x,y);
      }
      for (let n=-1;n<=1;n+=2) {
        const dx=fy*n*.43;
        line(c,dive ? cream : '#d9efd18c',k*.063,x+k*dx,y,X(a.x+dx-fx*1.9,trail),Y(trail));
      }
    }
    c.save();
    c.translate(x,y-(a.z+hop)*k); c.scale(size,size);
    c.lineCap='round'; c.lineJoin='round';
    if ((down&&!hero)||stunned) c.globalAlpha*=.86;
    const near=fx>0 ? 7 : 0, far=7-near;
    const pants=type ? '#dce9e8' : hero ? '#213c60' : trim;
    const small=!hero&&size<34;
    leg(far,pants,trim,small); leg(near,pants,trim,small);
    arm(far+4,trim,type,hero,heavy,small);
    const breadth=.339*Math.abs(fy)+.172*Math.abs(fx);
    const lower=.251*Math.abs(fy)+.18*Math.abs(fx);
    c.beginPath();
    c.moveTo(waist.x-lower,waist.y+.065); c.lineTo(neck.x-breadth,neck.y-.126);
    c.lineTo(neck.x+breadth,neck.y-.126); c.lineTo(waist.x+lower,waist.y+.065);
    c.closePath(); c.strokeStyle=ink; c.lineWidth=.115; c.stroke();
    c.fillStyle=main; c.fill();
    line(c,trim,.074,waist.x-lower,waist.y,waist.x+lower,waist.y);
    line(c,'#05173052',.068,neck.x+breadth*.82,neck.y,waist.x+lower*.82,waist.y-.08);
    if (!flat&&Math.abs(fy)>.41&&size*dpr>12) {
      c.save();
      c.translate(waist.x*.545+neck.x*.455,waist.y*.545+neck.y*.455);
      c.scale(.01*Math.abs(fy),.01*stretch);
      c.font=hero ? 'bold 51px Impact, Arial Black, sans-serif' : 'bold 39px Impact, Arial Black, sans-serif';
      c.fillStyle=type ? cream : hero ? gold : ink;
      c.fillText(hero ? '7' : digits[a.number],0,0,49); c.restore();
    }
    arm(near+4,trim,type,hero,heavy,small);
    if (hero||flat) {
      c.save(); c.translate(head.x,head.y);
      if (flat&&!pancake) c.rotate(Math.atan2(fx,fy*slope));
      paintHelmet(c,main,trim,hero,type,flat ? (pancake ? 1 : -1) : -fy,flat ? 0 : fx);
      c.restore();
    } else {
      const frame=Math.round(face*32/TAU)&31;
      c.drawImage(kit,frame*64,type ? 64 : 0,64,64,head.x-.5,head.y-.5,1,1);
    }
    if (hero&&a.hasBall) {
      const hand=joints[13];
      football(hand.x,hand.y-.158,.637,.36,true);
      oval(c,ink,hand.x-.076,hand.y+.043,.136,.085);
      oval(c,gold,hand.x-.076,hand.y+.035,.112,.049);
    }
    c.restore();
    const hx=x+head.x*size, hy=y+head.y*size-(a.z+hop)*k;
    if (stunned||pancake||a.proneKind==='shed') {
      for (let i=0;i<3;i++) stamp(star,gold,hx+Math.cos(clock*5+i*2.1)*k*.57,hy-k*.65+i*2,k*.48);
    } else if (type&&!flat&&!locked&&type!=='chaser') {
      const d=clamp(k*.8,11,25);
      badge(type,hx,hy-size*.4-d*.51,d);
    }
  }

  function lineup(s,f,dt) {
    const r=s.returner;
    let n=0;
    for (let group=0;group<3;group++) {
      const list=group===0 ? s.defenders : s.blockers;
      for (let i=0;i<(group===2 ? 1 : list.length);i++) {
        const a=group===2 ? r : list[i];
        steps[a.id]=(steps[a.id]||0)+a.speed*dt*2.58;
        if (a.y<=cy+3) continue;
        const k=unit(a.y), x=X(a.x,k), y=Y(k);
        if (x < -2*k||x>w+2*k||y>h+4*k) continue;
        let j=n++;
        while (j>0&&order[j-1].y<a.y) { order[j]=order[j-1]; j--; }
        order[j]=a;
        const low=a.state==='prone'||a.state==='lunge'||a.state==='tackled';
        disc('#0015294d',a.x+.13,a.y-.16,.712,low ? 1.14 : .48);
        disc('#00152950',a.x,a.y,.44,.28);
      }
    }
    marker(r);
    for (let i=0;i<n;i++) {
      const a=order[i];
      let facing=a.facing;
      if (a.state==='block'||a.state==='blocked') {
        for (let j=0;j<s.blocks.length;j++) {
          const pair=s.blocks[j];
          if (a!==pair.b&&a!==pair.d) continue;
          facing=Math.atan2(pair.d.y-pair.b.y,pair.d.x-pair.b.x)+(a===pair.d ? PI : 0);
          break;
        }
      }
      // Fade a foreground player only where it would mask the ball carrier.
      if (a.y<r.y&&r.y-a.y<4.8&&Math.abs(a.x-r.x)<1.2) c.globalAlpha=.48;
      player(a,a.type ? f.away : f.home,a===r,facing);
      c.globalAlpha=1;
    }
    for (let i=0;i<s.blocks.length;i++) {
      const pair=s.blocks[i], y=(pair.b.y+pair.d.y)*.5;
      if (y<=cy+4) continue;
      const k=unit(y), x=X((pair.b.x+pair.d.x)*.5,k);
      stamp(bolt,cream,x,Y(k,2.46),k*.68);
    }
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
      p.z=kind==='confetti' ? 1.8 : .05;
      p.vz=kind==='confetti' ? 8+rand()*9 : 2+rand()*4;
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
      if (p.y<=cy+3) continue;
      const k=unit(p.y), x=X(p.x,k), y=Y(k,Math.max(.035,p.z));
      c.globalAlpha=clamp(p.life/p.ttl*1.7,0,1);
      if (ground) {
        const radius=(1-p.life/p.ttl)*2.6;
        disc(p.color,p.x,p.y,radius,radius,2.5);
      } else if (p.kind==='confetti') box(c,p.color,x,y,Math.cos(p.life*14)*k*.18,k*.18);
      else line(c,p.color,2,x,y,x-p.vx*k*.031,y+(p.vz+p.vy*.5)*k*.031);
    }
    c.globalAlpha=1;
  }

  const weatherBits=Array.from({length:420},()=>({x:rand(),y:rand(),z:rand(),rate:rand()+.55}));
  const wrap=(n,m)=>((n%m)+m)%m;
  function atmosphere(stage) {
    const wx=stage.weather;
    if (wx==='clear'||wx==='night') return;
    const t=motion.matches ? 0 : clock;
    const count=Math.min(weatherBits.length,w*h/(wx==='wind' ? 9300 : 2400)+60);
    const wind=stage.wind;
    for (let i=0;i<count;i++) {
      const p=weatherBits[i], v=t*p.rate;
      // Wrap a volume around the camera, keeping nearby flakes large and fast.
      const d=8+wrap(p.y*58-cy+wind.y*t,58), k=focal/d;
      const width=w/k+4;
      const dx=wx==='wind' ? wind.x*t : wx==='rain' ? -t*4 : Math.cos(v)*.57;
      const x=mid+(wrap(p.x*width+dx-cx,width)-width*.5)*k;
      const z=wx==='wind' ? .35+p.z*5 : wrap(p.z*28-v*(wx==='rain' ? 20 : 2.8),28);
      const y=Y(k,z);
      if (y<0||y>h) continue;
      if (wx==='snow') oval(c,'#fffD',x,y,clamp(k*.053,.72,3.7));
      else if (wx==='rain') line(c,'#bfe7ff79',1,x,y,x-k*.08,y+k*.42);
      else {
        const end=focal/(d+wind.y*.21);
        if (i%3) line(c,'#fff9cb69',1.5,x,y,mid+((x-mid)/k+wind.x*.21)*end,Y(end,z));
        else line(c,'#f2b947',k*.082,x,y,x+wind.x*k*.038,y-wind.y*k*.038);
      }
    }
  }

  function gust(s) {
    const wind=s.stage.wind, x=s.returner.x, y=s.returner.y+9.4;
    const angle=Math.atan2(wind.y,wind.x), dx=Math.cos(angle), dy=Math.sin(angle);
    for (let i=0;i<3;i++) {
      const a=x+dx*(i-1)*.88, b=y+dy*(i-1)*.88, v=unit(b+.42*dy);
      const l=unit(b-.4*dy-.74*dx), r=unit(b-.4*dy+.74*dx);
      const k=unit(b-.16*dy);
      quad(i===2 ? '#fff6cfb8' : '#ffbe288e',X(a+dx*.42,v),Y(v),
        X(a-.4*dx+.74*dy,l),Y(l),X(a-.16*dx,k),Y(k),X(a-.4*dx-.74*dy,r),Y(r));
    }
  }

  function radar(s) {
    const phone=w<620, r=s.returner;
    const width=clamp(Math.min(h*.107,w*.143),42,102), height=width*1.8;
    const x=phone ? 13 : 23, y=radarTop;
    const sx=width/W, sy=height/(L+2*E);
    c.save(); c.translate(x,y);
    box(c,'#04152bdc',-5,-5,width+10,height+10);
    box(c,'#28536499',0,0,width,height);
    box(c,'#ffbf274a',0,height-E*sy,width,E*sy);
    box(c,'#ff86644c',0,0,width,E*sy);
    for (let j=0;j<=L;j+=10) box(c,j%50 ? '#c3f0ff42' : '#f1ffe4b0',0,(j+E)*sy,width,1);
    box(c,'#f1ffe4a6',0,0,1,height); box(c,'#f1ffe4a6',width-1,0,1,height);
    const dot=width*.032;
    for (let group=0;group<2;group++) {
      const list=group ? s.defenders : s.blockers;
      for (let i=0;i<list.length;i++) {
        const a=list[i], u=sx*a.x, v=sy*(L+E-a.y);
        if (a.state==='prone') continue;
        if (group) oval(c,'#ff816a',u,v,dot+.45);
        else box(c,mint,u-dot,v-dot,2*dot,2*dot);
      }
    }
    const u=r.x*sx, v=(L+E-r.y)*sy;
    oval(c,ink,u,v,dot+3.8); oval(c,gold,u,v,dot+2);
    if (s.phase==='kick') {
      const p=s.ball.state==='loose' ? s.ball : s.ball.landing;
      oval(c,cream,p.x*sx,(L+E-p.y)*sy,1.8);
    }
    c.restore();
  }

  function warnings(s) {
    const r=s.returner;
    for (let i=0;i<s.defenders.length;i++) {
      const a=s.defenders[i], dx=a.x-r.x, dy=a.y-r.y;
      if ((a.state!=='run'&&a.state!=='lunge')||dx*dx+dy*dy>16*16) continue;
      const k=unit(a.y), x=X(a.x,k), y=Y(k,1);
      if (a.y>cy&&x>0&&x<w&&y<h) continue;
      const bottom=a.y<=cy||y>=h;
      const u=bottom ? clamp(x,w*.36,w*.61) : x<0 ? 14 : w-14;
      const v=bottom ? h-90 : clamp(y,h*.36,h-(w<660||h<=520 ? 222 : 94));
      c.save(); c.translate(u,v); c.rotate(Math.atan2(dx,dy));
      stamp(dart,ink,0,0,40); stamp(dart,'#ff7857',0,0,29); c.restore();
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
    const bar=document.querySelector('.hud-top');
    const inset=bar ? parseFloat(getComputedStyle(bar).top)||0 : 0;
    radarTop=inset+(h<=520 ? 62 : w<620 ? 81 : 89);
    snap=true; cachedStage=null;
    if (poster) paintPoster();
  }

  function reset(s) {
    snap=true; shake=clock=cutDelay=0; lastFace=s.returner.facing;
    for (let i=0;i<bits.length;i++) bits[i].life=0;
    for (const id in steps) steps[id]=0;
  }

  function draw(s,f) {
    if (!s || !w || !h || (f.paused && !snap)) return;
    const dt=f.paused ? 0 : f.dt, demo=f.mode==='attract';
    clock+=dt;
    camera(s,dt,demo);
    const px=clamp(Math.ceil(h*dpr/29),18,32);
    if (cachedStage!==s.stage || density!==px) buildField(s.stage,f.home,f.away,px);
    bowl(s.stage);
    turf(s.stage);
    furniture(f);
    box(c,vignette,0,h*.72,w,h*.28);
    if (!demo) {
      if (s.stage.weather==='wind') gust(s);
      landing(s.ball);
      effects(s,dt,true);
    }
    const b=s.ball;
    if (b.state!=='held') disc('#04142688',b.x,b.y,.46,.36);
    if (b.state==='air' && b.z>1) {
      disc('#07213c9e',b.x,b.y,.78,.78,3);
      disc(cream,b.x,b.y,.78,.78,1.3);
    }
    lineup(s,f,dt);
    looseOrFlying(b);
    if (!demo) {
      effects(s,dt,false);
      atmosphere(s.stage);
      radar(s);
      if (s.phase==='run') warnings(s);
    }
  }

  RB.Render={init,resize,reset,onEvent,draw};
})(globalThis.RB = globalThis.RB || {});
