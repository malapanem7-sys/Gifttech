(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var toggleBtn = document.getElementById('toggle-gift');
  function $(id) { return document.getElementById(id); }

  /* ---------------- page interactions (work without WebGL) ---------------- */

  // cards tilt toward the pointer
  var canHover = !!(window.matchMedia && window.matchMedia('(hover: hover)').matches);
  if (canHover && !reduce) {
    Array.prototype.forEach.call(document.querySelectorAll('.card'), function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(900px) rotateX(' + (-py * 6).toFixed(2) + 'deg) rotateY(' + (px * 8).toFixed(2) + 'deg)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; });
    });
  }

  // copy helper: clipboard first, then select the text so the viewer can copy it
  function copyText(text, btn, selTarget) {
    var label = btn.getAttribute('data-label');
    if (!label) { label = btn.textContent; btn.setAttribute('data-label', label); }
    function done(msg) {
      btn.textContent = msg;
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { btn.textContent = label; }, 2200);
    }
    function fallback() {
      try {
        if (selTarget) {
          if (selTarget.select) { selTarget.focus(); selTarget.select(); }
          else {
            var rg = document.createRange(); rg.selectNodeContents(selTarget);
            var s = window.getSelection(); s.removeAllRanges(); s.addRange(rg);
          }
        }
      } catch (e) {}
      done('Selected. Press Ctrl+C');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try { navigator.clipboard.writeText(text).then(function () { done('Copied'); }, fallback); }
      catch (e) { fallback(); }
    } else { fallback(); }
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (b) {
    b.addEventListener('click', function () {
      copyText(b.getAttribute('data-copy'), b, $(b.getAttribute('data-select')));
    });
  });

  // message builder (contact page only)
  if ($('builder')) {
    var needs = [
      { id: 'c-design', key: 'design', text: 'web design and development' },
      { id: 'c-host', key: 'host', text: 'hosting and domains' },
      { id: 'c-maint', key: 'maint', text: 'website maintenance' },
      { id: 'c-gbp', key: 'gbp', text: 'Google Business Profile setup' },
      { id: 'c-wa', key: 'wa', text: 'WhatsApp Business setup' },
      { id: 'c-social', key: 'social', text: 'social media management' },
      { id: 'c-mkt', key: 'mkt', text: 'digital marketing' },
      { id: 'c-ai', key: 'ai', text: 'AI automation and chatbots' }
    ];
    var joinList = function (a) {
      if (a.length < 2) return a.join('');
      if (a.length === 2) return a[0] + ' and ' + a[1];
      return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
    };
    var build = function () {
      var name = $('f-name').value.trim();
      var biz = $('f-biz').value.trim();
      var note = $('f-note').value.trim();
      var picked = needs.filter(function (n) { return $(n.id).checked; }).map(function (n) { return n.text; });
      var intro = name ? 'my name is ' + name + (biz ? ' from ' + biz : '') : (biz ? "I'm from " + biz : '');
      var s = 'Hi Gift Tech' + (intro ? ', ' + intro + '.' : '.');
      s += picked.length ? " I'm interested in " + joinList(picked) + '.' : " I'd like to find out about your services.";
      if (note) s += ' ' + note;
      s += ' Please send me a free quote.';
      $('f-out').value = s;
      $('send-wa').href = 'https://wa.me/27620912925?text=' + encodeURIComponent(s);
      $('send-mail').href = 'mailto:malapanem7@gmail.com?subject=' + encodeURIComponent('Website enquiry') + '&body=' + encodeURIComponent(s);
    };
    ['f-name', 'f-biz', 'f-note'].forEach(function (id) { $(id).addEventListener('input', build); });
    needs.forEach(function (n) { $(n.id).addEventListener('change', build); });
    $('builder').addEventListener('submit', function (e) {
      e.preventDefault();
      build();
      copyText($('f-out').value, $('copy-msg'), $('f-out'));
    });
    // a "need" chosen on another page arrives as ?need=...
    var m = /[?&]need=([a-z]+)/.exec(location.search);
    if (m) {
      var hit = needs.filter(function (n) { return n.key === m[1]; })[0];
      if (hit) { needs.forEach(function (n) { $(n.id).checked = false; }); $(hit.id).checked = true; }
    }
    build();
  }

  /* ---------------- 3D stage ---------------- */
  var canvas = $('stage');
  if (!window.THREE) { root.classList.add('no-webgl'); return; }
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) { root.classList.add('no-webgl'); return; }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  var BASE_H = 3.1; // visual height of the box with its bow, in world units
  var C = { indigo: 0x3B2FD6, lid: 0x5B4FF0, coral: 0xFF6B4A, violet: 0x8B82FF, soft: 0xB8B2FF, ink: 0x0E1033 };

  // lights
  scene.add(new THREE.AmbientLight(0x9a93ff, 0.75));
  var sun = new THREE.DirectionalLight(0xffffff, 0.95); sun.position.set(4, 6, 7); scene.add(sun);
  var warm = new THREE.PointLight(C.coral, 1.2, 32); warm.position.set(-5, 2, 5); scene.add(warm);
  var cool = new THREE.PointLight(C.lid, 1.3, 32); cool.position.set(5, -3, 4); scene.add(cool);

  // materials
  var mBody = new THREE.MeshStandardMaterial({ color: C.indigo, roughness: 0.38, metalness: 0.15 });
  var mLid = new THREE.MeshStandardMaterial({ color: C.lid, roughness: 0.35, metalness: 0.15 });
  var mRib = new THREE.MeshStandardMaterial({ color: C.coral, roughness: 0.4, metalness: 0.1, emissive: 0x3a0f05 });
  var mNode = new THREE.MeshStandardMaterial({ color: C.coral, emissive: C.coral, emissiveIntensity: 0.9, roughness: 0.3 });

  // helpers
  function rrect(w, h, r) {
    var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function slab(w, d, h, r, b, mat) { // footprint w x d, height h, Y up
    var g = new THREE.ExtrudeGeometry(rrect(w - 2 * b, d - 2 * b, r), {
      depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 6
    });
    g.rotateX(-Math.PI / 2); g.center();
    return new THREE.Mesh(g, mat);
  }
  function trace(parent, pts, r, mat) {
    var g = new THREE.Group(), up = new THREE.Vector3(0, 1, 0);
    for (var i = 0; i < pts.length; i++) {
      var s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
      s.position.copy(pts[i]); g.add(s);
      if (i > 0) {
        var a = pts[i - 1], b = pts[i], d = new THREE.Vector3().subVectors(b, a);
        var c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), mat);
        c.position.copy(a).add(b).multiplyScalar(0.5);
        c.quaternion.setFromUnitVectors(up, d.clone().normalize());
        g.add(c);
      }
    }
    parent.add(g);
    return g;
  }

  // the gift
  var rootGroup = new THREE.Group();   // placed on the active page anchor
  var tilt = new THREE.Group();        // mouse tilt, idle and scroll spin
  var model = new THREE.Group();       // floating offset
  rootGroup.add(tilt); tilt.add(model); model.position.y = -0.15;
  scene.add(rootGroup);
  var hitables = [];

  var body = slab(2.2, 2.2, 1.4, 0.15, 0.07, mBody); body.position.y = -0.6; model.add(body); hitables.push(body);
  var bandA = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.402, 2.22), mRib); bandA.position.y = -0.6; model.add(bandA); hitables.push(bandA);
  var bandB = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.402, 0.34), mRib); bandB.position.y = -0.6; model.add(bandB); hitables.push(bandB);

  var lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.1, -1.25); model.add(lidPivot);
  var lid = slab(2.5, 2.5, 0.46, 0.16, 0.07, mLid); lid.position.set(0, 0.23, 1.25); lidPivot.add(lid); hitables.push(lid);
  var lidA = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.462, 2.52), mRib); lid.add(lidA); hitables.push(lidA);
  var lidB = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.462, 0.34), mRib); lid.add(lidB); hitables.push(lidB);

  // circuit-trace bow
  var bow = new THREE.Group(); bow.position.set(0, 0.46, 1.25); lidPivot.add(bow);
  [0, Math.PI / 2].forEach(function (ang) {
    [-1, 1].forEach(function (sx) {
      var plane = new THREE.Group(); plane.rotation.y = ang; bow.add(plane);
      var pts = [[0, 0], [0, 0.3], [0.7, 0.95], [1.15, 0.95]].map(function (p) { return new THREE.Vector3(p[0] * sx, p[1], 0); });
      trace(plane, pts, 0.055, mRib);
      var node = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), mNode);
      node.position.set(1.22 * sx, 0.95, 0); plane.add(node);
    });
  });

  // glow inside the box, beam and sparks (visible when open)
  var glow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xFF8A6A, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.y = 0.104; model.add(glow);
  var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 1.0, 3.2, 28, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xFFB199, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 1.7; model.add(beam);
  var inner = new THREE.PointLight(C.coral, 0, 7); inner.position.set(0, 0.4, 0); model.add(inner);

  var SN = 70, sp = new Float32Array(SN * 3), sv = new Float32Array(SN);
  for (var si = 0; si < SN; si++) {
    sp[si * 3] = (Math.random() - 0.5) * 1.6; sp[si * 3 + 1] = 0.15 + Math.random() * 3; sp[si * 3 + 2] = (Math.random() - 0.5) * 1.6;
    sv[si] = 0.5 + Math.random() * 1.2;
  }
  var sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  var sparkMat = new THREE.PointsMaterial({ color: 0xFFC4B3, size: 0.075, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  var sparks = new THREE.Points(sparkGeo, sparkMat); model.add(sparks);

  // service icons that rise out of the open gift
  var icons = new THREE.Group(); icons.position.y = 2.15; model.add(icons);
  function monitor() {
    var g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.52, 0.06), new THREE.MeshStandardMaterial({ color: C.violet, roughness: 0.4 })));
    var scr = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.4), new THREE.MeshBasicMaterial({ color: C.ink })); scr.position.z = 0.034; g.add(scr);
    [0.1, 0, -0.1].forEach(function (y, i) {
      var bar = new THREE.Mesh(new THREE.PlaneGeometry(0.4 - i * 0.08, 0.04), new THREE.MeshBasicMaterial({ color: i === 1 ? C.soft : C.coral }));
      bar.position.set(-0.07 + i * -0.0, y, 0.04); g.add(bar);
    });
    var st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.05), new THREE.MeshStandardMaterial({ color: C.violet })); st.position.y = -0.33; g.add(st);
    var bs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.16), new THREE.MeshStandardMaterial({ color: C.violet })); bs.position.y = -0.43; g.add(bs);
    return g;
  }
  function globe() {
    var g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), new THREE.MeshStandardMaterial({ color: C.lid, roughness: 0.4 })));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.375, 14, 10), new THREE.MeshBasicMaterial({ color: C.soft, wireframe: true, transparent: true, opacity: 0.8 })));
    return g;
  }
  function gear() {
    var g = new THREE.Group();
    var d = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 8), new THREE.MeshStandardMaterial({ color: C.coral, roughness: 0.4 })); d.rotation.x = Math.PI / 2; g.add(d);
    var h = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 18), new THREE.MeshBasicMaterial({ color: C.ink })); h.rotation.x = Math.PI / 2; g.add(h);
    var t = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 8), new THREE.MeshStandardMaterial({ color: 0xFFB199 })); g.add(t);
    return g;
  }
  var iconList = [monitor(), globe(), gear()];
  iconList.forEach(function (ic, i) {
    var a = (i / 3) * Math.PI * 2;
    ic.position.set(Math.cos(a) * 1.7, Math.sin(i * 1.7) * 0.15, Math.sin(a) * 1.7);
    icons.add(ic); ic.scale.setScalar(0.001);
  });

  // thin orbit rings
  var rings = [];
  [[2.35, 0.55, Math.PI / 2.15, 0], [2.75, 0.32, Math.PI / 2.7, 0.5]].forEach(function (r) {
    var m = new THREE.Mesh(new THREE.TorusGeometry(r[0], 0.014, 8, 120),
      new THREE.MeshBasicMaterial({ color: C.violet, transparent: true, opacity: r[1] }));
    m.rotation.x = r[2]; m.rotation.z = r[3]; m.position.y = 0.15; model.add(m); rings.push(m);
  });

  // ambient field: stars and drifting cubes behind the page
  var STARS = 380, stp = new Float32Array(STARS * 3);
  for (var k = 0; k < STARS; k++) {
    stp[k * 3] = (Math.random() - 0.5) * 34; stp[k * 3 + 1] = (Math.random() - 0.5) * 20; stp[k * 3 + 2] = -Math.random() * 12;
  }
  var starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(stp, 3));
  var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: C.soft, size: 0.05, transparent: true, opacity: 0.55, depthWrite: false }));
  scene.add(stars);
  var cubes = [], cubeGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  var cubeCols = [C.lid, C.coral, C.violet, C.indigo];
  for (var q = 0; q < 26; q++) {
    var cm = new THREE.Mesh(cubeGeo, new THREE.MeshStandardMaterial({ color: cubeCols[q % 4], roughness: 0.4, emissive: cubeCols[q % 4], emissiveIntensity: 0.25 }));
    cm.userData = { r: 4 + Math.random() * 5, a: Math.random() * 6.28, s: (0.04 + Math.random() * 0.08) * (Math.random() < 0.5 ? -1 : 1), y: (Math.random() - 0.5) * 9, p: Math.random() * 6.28 };
    cm.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    scene.add(cm); cubes.push(cm);
  }

  /* ---------------- state ---------------- */
  var st = { open: false, openAmt: 0, yaw: 0.6, spin: 0, mx: 0, my: 0, px: 0, py: 0, clientX: -1, clientY: -1, ui: false, autoDone: false, lastSY: window.scrollY || 0 };
  var pos = new THREE.Vector3(3, 0, 0), targetPos = new THREE.Vector3(3, 0, 0), scl = 0.001, targetScl = 0.001;
  var anchors = Array.prototype.slice.call(document.querySelectorAll('[data-anchor]'));
  var ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = new THREE.Vector3();
  var activeId = '';

  function setOpen(v) {
    st.open = v;
    if (toggleBtn) { toggleBtn.textContent = v ? 'Close the gift' : 'Open the gift'; toggleBtn.setAttribute('aria-pressed', v ? 'true' : 'false'); }
  }
  if (toggleBtn) toggleBtn.addEventListener('click', function () { setOpen(!st.open); });

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  window.addEventListener('resize', resize); resize();

  window.addEventListener('pointermove', function (e) {
    st.px = (e.clientX / window.innerWidth - 0.5) * 2;
    st.py = (e.clientY / window.innerHeight - 0.5) * 2;
    st.clientX = e.clientX; st.clientY = e.clientY;
    st.ui = !!(e.target && e.target.closest && e.target.closest('a,button,input,textarea,label,.card,.panel,.detail,header'));
  }, { passive: true });
  window.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('a,button,input,textarea,label,select')) return;
    if (overGift(e.clientX, e.clientY)) setOpen(!st.open);
  });

  function overGift(cx, cy) {
    if (scl < 0.2 || cx < 0) return false;
    ndc.set(cx / window.innerWidth * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(hitables, false).length > 0;
  }
  function toWorld(cx, cy) {
    tmp.set(cx / window.innerWidth * 2 - 1, -(cy / window.innerHeight) * 2 + 1, 0.5).unproject(camera);
    var dir = tmp.sub(camera.position).normalize();
    var t = -camera.position.z / dir.z;
    return new THREE.Vector3().copy(camera.position).addScaledVector(dir, t);
  }
  function unitsPerPx() {
    return (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z) / window.innerHeight;
  }
  function pickAnchor() {
    var best = null, bd = 1e9, vh = window.innerHeight;
    anchors.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      if (r.bottom < 0 || r.top > vh) return;
      var d = Math.abs(r.top + r.height / 2 - vh * 0.5);
      if (d < bd) { bd = d; best = { el: el, r: r }; }
    });
    return best;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------------- frame loop ---------------- */
  var last = performance.now(), t = 0;
  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;

    // follow the active anchor
    var a = pickAnchor();
    if (a) {
      var c = toWorld(a.r.left + a.r.width / 2, a.r.top + a.r.height / 2);
      targetPos.copy(c);
      targetScl = clamp(Math.min(a.r.width, a.r.height) * unitsPerPx() / BASE_H, 0.35, 1.5);
      var id = a.el.getAttribute('data-anchor');
      if (id !== activeId) {
        activeId = id;
        if (id === 'contact' && !st.autoDone) { st.autoDone = true; setOpen(true); }
      }
    } else { targetScl = 0.001; }
    var kf = 1 - Math.exp(-dt * (reduce ? 30 : 4.5));
    pos.lerp(targetPos, kf); scl += (targetScl - scl) * kf;
    rootGroup.position.copy(pos); rootGroup.scale.setScalar(Math.max(scl, 0.001)); rootGroup.visible = scl > 0.02;

    // scroll adds spin, mouse adds tilt
    var sy = window.scrollY || 0, ds = sy - st.lastSY; st.lastSY = sy;
    if (!reduce) st.spin = clamp(st.spin + ds * 0.045, -7, 7);
    st.spin *= Math.pow(0.03, dt);
    st.yaw += ((reduce ? 0 : 0.28) + st.spin) * dt;
    var km = 1 - Math.exp(-dt * 4);
    st.mx += (st.px - st.mx) * km; st.my += (st.py - st.my) * km;
    tilt.rotation.y = st.yaw + st.mx * 0.45;
    tilt.rotation.x = st.my * 0.22 + (reduce ? 0 : Math.sin(t * 0.8) * 0.03);
    model.position.y = -0.15 + (reduce ? 0 : Math.sin(t * 1.1) * 0.08);

    // open / close
    var target = st.open ? 1 : 0;
    st.openAmt += (target - st.openAmt) * (1 - Math.exp(-dt * (reduce ? 30 : 4.2)));
    var o = st.openAmt;
    lidPivot.rotation.x = -o * 1.95;
    glow.material.opacity = o * 0.85;
    beam.material.opacity = o * 0.16; beam.visible = o > 0.01;
    inner.intensity = o * 2.3;
    sparkMat.opacity = o * 0.95; sparks.visible = o > 0.01;
    if (o > 0.01 && !reduce) {
      var p = sparkGeo.attributes.position.array;
      for (var i = 0; i < SN; i++) {
        p[i * 3 + 1] += sv[i] * dt * (0.4 + o * 1.6);
        if (p[i * 3 + 1] > 3.2) { p[i * 3] = (Math.random() - 0.5) * 1.6; p[i * 3 + 1] = 0.15; p[i * 3 + 2] = (Math.random() - 0.5) * 1.6; sv[i] = 0.5 + Math.random() * 1.2; }
      }
      sparkGeo.attributes.position.needsUpdate = true;
    }
    mNode.emissiveIntensity = 0.7 + (reduce ? 0 : Math.sin(t * 2.4) * 0.35) + o * 0.6;
    icons.rotation.y += reduce ? 0 : dt * 0.6;
    iconList.forEach(function (ic, i) {
      var s = clamp(o * 1.5 - i * 0.25, 0, 1);
      s = s * s * (3 - 2 * s);
      ic.scale.setScalar(Math.max(s, 0.001)); ic.rotation.y += reduce ? 0 : dt * (0.8 + i * 0.3);
    });
    rings[0].rotation.z += reduce ? 0 : dt * 0.12; rings[1].rotation.z -= reduce ? 0 : dt * 0.09;

    // ambient field
    stars.position.x = -st.mx * 0.35; stars.position.y = st.my * 0.2;
    for (var j = 0; j < cubes.length; j++) {
      var u = cubes[j].userData;
      if (!reduce) { u.a += u.s * dt; cubes[j].rotation.x += dt * 0.4; cubes[j].rotation.y += dt * 0.3; }
      cubes[j].position.set(Math.cos(u.a) * u.r, u.y + Math.sin(t * 0.6 + u.p) * 0.3, Math.sin(u.a) * u.r * 0.5 - 3);
    }

    // hover cursor
    var over = !st.ui && overGift(st.clientX, st.clientY);
    root.classList.toggle('over-gift', over);

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
