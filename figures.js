// Hình minh họa tự vẽ bằng SVG. Mỗi hình: { id, rules: [các Rule liên quan], t: [Anh, Việt], c: chú thích, draw(L) → mảng SVG }.
// L(en, vi) chọn chữ theo ngôn ngữ. Màu lấy từ biến CSS trong index.html để chế độ đêm đổi được.
const FIGS = (() => {
  /* ---------- Nét vẽ cơ bản ---------- */
  const svg = (w, h, body, bg = 'var(--sea)') => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><rect width="${w}" height="${h}" rx="10" fill="${bg}"/>${body}</svg>`;
  const txt = (x, y, s, o = '') => `<text x="${x}" y="${y}" ${/text-anchor/.test(o) ? '' : 'text-anchor="middle"'} fill="var(--ink)" font-size="12" ${o}>${s}</text>`;
  const LEFT = 'text-anchor="start"';
  // Đèn: chữ cái R/G/W/Y trong vòng tròn để chế độ đêm toàn màu đỏ vẫn đọc được
  const lamp = (x, y, c, flash) => `<circle cx="${x}" cy="${y}" r="14" fill="var(--l${c})" opacity=".22"/><circle cx="${x}" cy="${y}" r="8.5" fill="var(--l${c})"/>` +
    (flash ? `<circle cx="${x}" cy="${y}" r="14" fill="none" stroke="var(--l${c})" stroke-width="1.5" stroke-dasharray="3 4"/>` : '') +
    `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#000">${c}</text>`;
  const SH = 'fill="var(--shape)"';
  const shape = {
    ball: (x, y) => `<circle cx="${x}" cy="${y}" r="10" ${SH}/>`,
    diamond: (x, y) => `<path d="M${x},${y - 12}l10,12l-10,12l-10,-12z" ${SH}/>`,
    coneUp: (x, y) => `<path d="M${x},${y - 10}l11,20h-22z" ${SH}/>`,
    coneDown: (x, y) => `<path d="M${x},${y + 10}l11,-20h-22z" ${SH}/>`,
    cylinder: (x, y) => `<rect x="${x - 9}" y="${y - 18}" width="18" height="36" ${SH}/>`,
    cones: (x, y) => `<path d="M${x},${y}l11,-19h-22zM${x},${y}l11,19h-22z" ${SH}/>`,
    flagA: (x, y) => `<path d="M${x},${y - 14}h15v28h-15z" fill="#fff" stroke="var(--shape)"/><path d="M${x + 15},${y - 14}h21l-9,14l9,14h-21z" fill="var(--blue)" stroke="var(--shape)"/>`
  };
  // Tàu nhìn từ mạn phải, mũi ở bên phải
  const hull = (day, sail) => {
    const f = day ? 'var(--hullday)' : 'var(--hull)';
    return `<path d="M28,128h222l22,-24h-248z" fill="${f}"/>` + (sail
      ? `<path d="M150,104V18M150,24L84,98H150M156,34L226,98H156" stroke="${f}" stroke-width="3" fill="${f}" fill-opacity=".45"/>`
      : `<path d="M52,104V76h48v28zM60,76V62h30v14z" fill="${f}"/><path d="M76,62V14M150,104V14M216,104V34" stroke="${f}" stroke-width="3"/>`) +
      `<path d="M0,128q15,-6 30,0t30,0t30,0t30,0t30,0t30,0t30,0t30,0t30,0t30,0" fill="none" stroke="var(--wave)" stroke-width="2"/>`;
  };
  /* Một loại tàu = 1 khung đêm + 1 khung ngày.
     mast: số đèn cột trước xếp dọc; aft: có đèn cột sau; mid: đèn khắp bốn phía ở cột giữa (từ trên xuống); extra: thêm nét vẽ riêng */
  function vessel(L, o) {
    let n = hull(false, o.sail);
    for (let i = 0; i < (o.mast || 0); i++) n += lamp(216, 38 + i * 19, 'W');
    if (o.aft) n += lamp(76, 18, 'W');
    const low = o.mast && o.side; // Annex I 2(f): đèn khắp bốn phía nằm dưới đèn cột
    (o.mid || []).forEach((c, i) => { n += lamp(150, low ? 58 + i * 17 : 18 + i * 21, c[0], c[1] === '*'); });
    if (o.side) n += lamp(118, 94, 'G');
    if (o.stern) n += lamp(30, 98, 'W');
    if (o.tow) n += lamp(30, 78, 'Y');
    n += (o.night || '') + txt(150, 150, L('Night', 'Đêm'), 'font-weight="700"');
    const out = [svg(300, 160, n)];
    if (o.day || o.dayExtra) {
      let d = hull(true, o.sail);
      (o.day || []).forEach((k, i) => { d += shape[k](o.dayX || 150, 26 + i * 28); });
      out.push(svg(300, 160, d + (o.dayExtra || '') + txt(150, 150, L('Day', 'Ngày'), 'font-weight="700" style="fill:var(--shape)"'), 'var(--day)'));
    }
    return out;
  }
  // Tàu nhìn từ trên xuống, h = hướng mũi (độ)
  const top = (x, y, h, cls = 'own', k = 1) => `<g transform="translate(${x},${y}) rotate(${h}) scale(${k})"><path d="M0,-24L10,-8V20H-10V-8z" fill="var(--${cls})" stroke="var(--ink)" stroke-width="1"/></g>`;
  const pol = (x, y, r, b) => { const a = b * Math.PI / 180; return [+(x + r * Math.sin(a)).toFixed(1), +(y - r * Math.cos(a)).toFixed(1)]; };
  const sector = (x, y, r, a, b, fill, op = .35) => { const p = pol(x, y, r, a), q = pol(x, y, r, b); return `<path d="M${x},${y}L${p}A${r},${r} 0 ${b - a > 180 ? 1 : 0} 1 ${q}z" fill="${fill}" fill-opacity="${op}" stroke="${fill}"/>`; };
  const arrow = (d, c = 'var(--go)', dash) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="3" ${dash ? 'stroke-dasharray="6 5"' : ''} marker-end="url(#ah)"/>`;
  const DEFS = `<defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="context-stroke"/></marker></defs>`;
  // Âm hiệu: 's' = ngắn, 'l' = dài, 'b' = hồi chuông, 'g' = hồi cồng, '1' = tiếng chuông rời
  function sounds(L, rows) {
    const rowH = 46, h = rows.length * rowH + 12; let b = '';
    rows.forEach((r, i) => {
      const y = 24 + i * rowH; let x = 14;
      b += txt(14, y - 4, r[1], LEFT);
      for (const c of r[0]) {
        if (c === 's' || c === 'l') { const w = c === 's' ? 12 : 52; b += `<rect x="${x}" y="${y + 3}" width="${w}" height="12" rx="3" fill="var(--go)"/>`; x += w + 8; }
        else if (c === '1') { b += `<circle cx="${x + 5}" cy="${y + 9}" r="5" fill="var(--lY)"/>`; x += 16; }
        else { const w = 92; b += `<rect x="${x}" y="${y + 1}" width="${w}" height="16" rx="8" fill="none" stroke="var(--lY)" stroke-width="2"/>` + txt(x + w / 2, y + 13, c === 'b' ? L('bell 5 s', 'chuông 5 s') : L('gong 5 s', 'cồng 5 s'), 'style="font-size:11px"'); x += w + 8; }
      }
    });
    return [svg(340, h, b)];
  }
  const F = [], add = (id, rules, t, c, draw) => F.push({ id, rules, t, c, draw });
  const V = (id, rules, t, c, o) => add(id, rules, t, c, L => vessel(L, typeof o === 'function' ? o(L) : o));

  /* ---------- Tình huống tránh va ---------- */
  add('bearing', ['7'], ['Constant bearing = risk of collision', 'Phương vị không đổi = có nguy cơ đâm va'],
    ['Range decreases while the compass bearing stays the same.', 'Khoảng cách giảm dần nhưng phương vị la bàn không đổi.'],
    L => { let b = DEFS; [[80, 190, 220], [80, 140, 180], [80, 90, 140]].forEach(([x, y, o], i) => { b += `<path d="M${x},${y}L${x + o},${y - o * .35}" stroke="var(--ink)" stroke-dasharray="4 4"/>` + top(x, y, 0, 'own', .7) + top(x + o, y - o * .35, 312, 'oth', .7) + txt(x - 28, y + 4, 't' + (i + 1)); }); return [svg(340, 225, b)]; });
  add('narrow', ['9'], ['Keep to the starboard side of the channel', 'Đi sát mép phải của luồng'], ['Each vessel keeps near the outer limit on her own starboard side.', 'Mỗi tàu đi sát mép ngoài của luồng ở phía mạn phải của mình.'],
    L => [svg(340, 200, DEFS + `<path d="M10,0H70Q95,100 70,200H10Q0,200 0,190V10Q0,0 10,0zM330,0H270Q245,100 270,200H330Q340,200 340,190V10Q340,0 330,0z" fill="var(--land)"/><path d="M170,0V174" stroke="var(--ink)" stroke-dasharray="8 8" opacity=".5"/>` + top(222, 130, 0) + arrow('M222,98V50') + top(118, 70, 180, 'oth') + arrow('M118,102V150') + txt(170, 190, L('Channel', 'Luồng')))]);
  add('tss', ['10'], ['Traffic separation scheme', 'Hệ thống phân luồng (TSS)'], ['Follow the lane direction. Cross with your heading at right angles; join at a small angle.', 'Đi đúng chiều tuyến. Cắt ngang với mũi tàu vuông góc; nhập tuyến với góc nhỏ.'],
    L => [svg(340, 240, DEFS + `<rect y="104" width="340" height="24" fill="var(--zone)" opacity=".6"/><path d="M0,40H340M0,192H340" stroke="var(--zone)" stroke-width="2" stroke-dasharray="10 6"/>` +
      top(60, 72, 270, 'oth', .8) + arrow('M36,72H8') + top(110, 160, 90, 'oth', .8) + arrow('M134,160H168') + top(240, 214, 0, 'own', .8) + arrow('M240,190V56', 'var(--go)', 1) + top(30, 216, 70, 'own', .7) + arrow('M50,209L88,190') +
      txt(170, 120, L('Separation zone', 'Dải phân cách')) + txt(170, 24, L('Inshore traffic zone', 'Vùng giao thông ven bờ')) + txt(296, 156, L('Cross at 90°', 'Cắt ngang 90°')) + txt(110, 232, L('Join: small angle', 'Nhập: góc nhỏ')))]);
  add('sail', ['12'], ['Sailing vessels', 'Hai tàu buồm'], ['Left: wind on different sides, port tack (P) gives way. Right: same side, windward vessel gives way.', 'Trái: ăn gió khác mạn, tàu ăn gió mạn trái (P) nhường. Phải: ăn gió cùng mạn, tàu trên gió nhường.'],
    L => {
      const s = (x, y, h, c, side) => top(x, y, h, c, .8) + `<path d="M0,-10Q${side * 14},4 ${side * 5},20" transform="translate(${x},${y}) rotate(${h})" stroke="var(--ink)" stroke-width="3" fill="none"/>`;
      return [svg(340, 210, DEFS + arrow('M170,8V38', 'var(--ink)') + txt(170, 54, L('Wind', 'Gió')) + `<path d="M170,66V200" stroke="var(--ink)" opacity=".3"/>` +
        s(45, 130, 50, 'own', 1) + s(125, 130, 310, 'oth', -1) + txt(45, 172, L('P: gives way', 'P: nhường')) + txt(125, 172, L('S: stands on', 'S: được nhường'), 'style="font-size:11px"') +
        s(236, 104, 275, 'own', -1) + s(262, 158, 325, 'oth', -1) + txt(256, 80, L('Windward: gives way', 'Trên gió: nhường'), 'style="font-size:11px"') + txt(258, 198, L('Leeward: stands on', 'Dưới gió: được nhường'), 'style="font-size:11px"'))];
    });
  add('overtake', ['13'], ['Overtaking sector', 'Cung vượt'], ['Coming up from more than 22.5° abaft the beam: at night only the sternlight is visible.', 'Đến gần từ hướng hơn 22,5° sau chính ngang: ban đêm chỉ thấy đèn lái.'],
    L => [svg(340, 240, DEFS + sector(170, 90, 120, 112.5, 247.5, 'var(--lY)', .22) + top(170, 90, 0, 'oth') + top(130, 196, 8) + arrow('M127,166L112,70') + txt(170, 34, L('Overtaken: stands on', 'Tàu bị vượt: được nhường')) + txt(210, 160, '135°') + txt(236, 230, L('Overtaking: gives way', 'Tàu vượt: nhường')))]);
  add('headon', ['14'], ['Head-on: both alter to starboard', 'Đối hướng: cả hai đổi hướng sang phải'], ['Pass port to port. One short blast each.', 'Qua nhau mạn trái đối mạn trái. Mỗi tàu một tiếng còi ngắn.'],
    L => [svg(340, 240, DEFS + top(170, 200, 0) + top(170, 40, 180, 'oth') + arrow('M170,168Q174,130 216,96') + arrow('M170,72Q166,110 124,144') + `<g transform="translate(272,120)">` + lamp(0, -34, 'W') + lamp(0, -12, 'W') + lamp(-24, 14, 'G') + lamp(24, 14, 'R') + `</g>` + txt(272, 166, L('What you see', 'Bạn nhìn thấy')))]);
  add('crossing', ['15', '16', '17'], ['Crossing: the vessel with the other to starboard gives way', 'Cắt hướng: thấy tàu kia ở mạn phải thì nhường'], ['Pass astern; avoid crossing ahead of the stand-on vessel.', 'Đi qua sau lái, tránh cắt qua trước mũi tàu được nhường đường.'],
    L => [svg(340, 240, DEFS + top(120, 200, 0) + top(270, 80, 270, 'oth') + arrow('M240,80H60', 'var(--ink)', 1) + arrow('M120,168Q122,134 200,130Q300,126 318,60') + txt(180, 208, L('Gives way', 'Nhường đường')) + txt(270, 50, L('Stands on', 'Được nhường')))]);
  add('hier', ['18'], ['Who keeps out of the way', 'Thứ tự nhường đường'], ['A vessel lower in the list keeps out of the way of those above, unless Rules 9, 10 and 13 say otherwise. For CBD: avoid impeding.', 'Tàu ở dưới nhường tàu ở trên, trừ khi Rule 9, 10 và 13 quy định khác. Với CBD: tránh cản trở.'],
    L => { const r = [L('Not under command · Restricted in ability', 'NUC mất điều động · RAM hạn chế điều động'), L('Constrained by draught (do not impede)', 'CBD khống chế mớn nước (không cản trở)'), L('Engaged in fishing', 'Đang đánh cá'), L('Sailing', 'Tàu buồm'), L('Power-driven', 'Tàu máy'), L('Seaplane · WIG in flight', 'Thủy phi cơ · WIG đang bay')];
      return [svg(340, 228, DEFS + r.map((s, i) => `<rect x="40" y="${10 + i * 36}" width="290" height="28" rx="6" fill="var(--hull)" ${i === 1 ? 'stroke="var(--lY)" stroke-dasharray="5 4"' : ''}/>` + txt(185, 29 + i * 36, s)).join('') + arrow('M20,212V20'))]; });
  add('fog', ['19'], ['Radar-only contact: alterations to avoid', 'Chỉ thấy trên radar: hướng đổi cần tránh'], ['Rule 19(d). The exception ahead is a vessel being overtaken.', 'Rule 19(d). Ngoại lệ ở phía trước là tàu đang bị vượt.'],
    L => [svg(340, 260, DEFS + sector(170, 130, 112, 270, 450, 'var(--lR)', .16) + sector(170, 130, 112, 90, 270, 'var(--lY)', .16) + top(170, 130, 0) + arrow('M158,102Q140,76 112,84', 'var(--lR)') + `<path d="M124,68l22,24M146,68l-22,24" stroke="var(--lR)" stroke-width="4"/>` +
      txt(170, 40, L('Target forward of the beam:', 'Mục tiêu trước chính ngang:')) + txt(170, 56, L('avoid altering to port', 'tránh đổi hướng sang trái'), 'font-weight="700"') + txt(170, 192, L('Target abeam or abaft:', 'Mục tiêu ngang hoặc sau:')) + txt(170, 208, L('avoid turning towards it', 'tránh đổi hướng về phía nó'), 'font-weight="700"'))]);

  /* ---------- Đèn và dấu hiệu ---------- */
  add('arcs', ['21'], ['Arcs of navigation lights', 'Cung chiếu sáng của đèn hành trình'], ['Masthead 225°, each sidelight 112.5°, sternlight and towing light 135°.', 'Đèn cột 225°, mỗi đèn mạn 112,5°, đèn lái và đèn lai dắt 135°.'],
    L => [svg(340, 260, sector(170, 130, 116, 247.5, 472.5, 'var(--lW)', .12) + sector(170, 130, 84, 247.5, 360, 'var(--lR)', .45) + sector(170, 130, 84, 0, 112.5, 'var(--lG)', .45) + sector(170, 130, 116, 112.5, 247.5, 'var(--lY)', .18) + top(170, 130, 0) +
      txt(170, 34, L('Masthead 225°', 'Đèn cột 225°')) + txt(126, 96, L('Port', 'Trái')) + txt(126, 111, L('112.5°', '112,5°')) + txt(214, 96, L('Stbd', 'Phải')) + txt(214, 111, L('112.5°', '112,5°')) + txt(170, 208, L('Sternlight 135°', 'Đèn lái 135°')))]);
  add('range', ['22'], ['Minimum visibility of lights (nautical miles)', 'Tầm nhìn xa tối thiểu của đèn (hải lý)'], ['*Vessels of 12 m or more but less than 20 m: masthead light 3 miles.', '*Tàu từ 12 m đến dưới 20 m: đèn cột 3 hải lý.'],
    L => { const rows = [['', '≥ 50 m', L('12 to < 50 m', '12 đến < 50 m'), '< 12 m'], [L('Masthead', 'Đèn cột'), 6, '5*', 2], [L('Sidelight', 'Đèn mạn'), 3, 2, 1], [L('Sternlight', 'Đèn lái'), 3, 2, 2], [L('Towing', 'Đèn lai dắt'), 3, 2, 2], [L('All-round', 'Bốn phía'), 3, 2, 2]];
      return [svg(340, 184, rows.map((r, i) => (i % 2 ? `<rect y="${4 + i * 29}" width="340" height="29" fill="var(--hull)" opacity=".5"/>` : '') + r.map((s, k) => txt([14, 150, 222, 294][k], 23 + i * 29, s, k ? (i ? 'font-weight="700"' : '') : LEFT)).join('')).join(''))]; });
  V('pdv50', ['23'], ['Power-driven, 50 m or more', 'Tàu máy dài từ 50 m'], ['Two masthead lights, sidelights, sternlight.', 'Hai đèn cột, đèn mạn, đèn lái.'], { mast: 1, aft: 1, side: 1, stern: 1 });
  V('pdvs', ['23'], ['Power-driven, less than 50 m', 'Tàu máy dài dưới 50 m'], ['The second masthead light is optional.', 'Đèn cột thứ hai không bắt buộc.'], { mast: 1, side: 1, stern: 1 });
  V('acv', ['23'], ['Air-cushion vessel, non-displacement mode', 'Tàu đệm khí ở trạng thái không lượng chiếm nước'], ['Extra all-round flashing yellow light.', 'Thêm đèn chớp vàng khắp bốn phía.'], { mast: 1, side: 1, stern: 1, mid: ['Y*'] });
  V('wig', ['23', '31'], ['WIG craft taking off, landing, in flight', 'Tàu WIG cất cánh, hạ cánh, đang bay'], ['Extra high-intensity all-round flashing red light.', 'Thêm đèn chớp đỏ cường độ cao khắp bốn phía.'], { mast: 1, side: 1, stern: 1, mid: ['R*'] });
  const barge = (day, far) => { const f = day ? 'var(--hullday)' : 'var(--hull)'; return `<path d="M10,128h92l10,-16h-104z" fill="${f}"/><path d="M112,114Q136,130 164,118" fill="none" stroke="${f}" stroke-width="2"/><path d="M164,128h116l14,-18h-132zM184,110V92h30v18zM246,110V20" fill="${f}" stroke="${f}" stroke-width="3"/>`; };
  const towFig = long => L => {
    let n = barge(false); for (let i = 0; i < (long ? 3 : 2); i++) n += lamp(246, 24 + i * 20, 'W');
    n += lamp(218, 100, 'G') + lamp(170, 104, 'W') + lamp(170, 84, 'Y') + lamp(92, 108, 'G') + lamp(14, 108, 'W') + txt(150, 150, L('Night', 'Đêm'), 'font-weight="700"');
    const out = [svg(300, 160, n)];
    if (long) out.push(svg(300, 160, barge(true) + `<path d="M60,112V96" stroke="var(--hullday)" stroke-width="3"/>` + shape.diamond(246, 34) + shape.diamond(60, 90) + txt(150, 150, L('Day', 'Ngày'), 'font-weight="700" style="fill:var(--shape)"'), 'var(--day)'));
    return out;
  };
  add('tow1', ['24'], ['Towing, tow 200 m or less', 'Lai kéo, đoàn lai không quá 200 m'], ['Two masthead lights in a vertical line; towing light above the sternlight. Tug of 50 m or more also shows the after masthead light.', 'Hai đèn cột thẳng đứng; đèn lai dắt trên đèn lái. Tàu kéo từ 50 m trưng thêm đèn cột sau.'], towFig(false));
  add('tow2', ['24'], ['Towing, tow over 200 m', 'Lai kéo, đoàn lai trên 200 m'], ['Three masthead lights; a diamond on both tug and tow by day.', 'Ba đèn cột; ban ngày tàu kéo và đối tượng bị kéo đều treo hình thoi.'], towFig(true));
  V('push', ['24'], ['Pushing ahead or towing alongside', 'Lai đẩy hoặc lai áp mạn'], ['Two masthead lights in a vertical line, sidelights, sternlight. No towing light.', 'Hai đèn cột thẳng đứng, đèn mạn, đèn lái. Không có đèn lai dắt.'], { mast: 2, side: 1, stern: 1 });
  V('sailv', ['25'], ['Sailing vessel underway', 'Tàu buồm đang hành trình'], ['Red over green at the masthead is optional. Under sail and power by day: cone, apex down.', 'Đèn đỏ trên xanh ở đỉnh cột là tùy chọn. Vừa buồm vừa máy, ban ngày: hình nón đỉnh xuống.'], { sail: 1, side: 1, stern: 1, mid: ['R', 'G'], dayExtra: `<path d="M150,18L262,104" stroke="var(--hullday)" stroke-width="2"/>` + shape.coneDown(206, 60) });
  V('trawl', ['26'], ['Trawling', 'Tàu lưới kéo'], ['Green over white. Sidelights and sternlight when making way. 50 m or more: also a masthead light abaft and higher.', 'Xanh trên trắng. Có trớn: thêm đèn mạn và đèn lái. Từ 50 m: thêm đèn cột ở phía sau, cao hơn.'], { mid: ['G', 'W'], side: 1, stern: 1, day: ['cones'] });
  V('fish', ['26'], ['Fishing, other than trawling', 'Đánh cá không phải lưới kéo'], ['Red over white. Gear beyond 150 m: white light or cone apex up towards the gear. Sidelights and sternlight when making way.', 'Đỏ trên trắng. Ngư cụ xa trên 150 m: đèn trắng hoặc nón đỉnh lên về phía ngư cụ. Có trớn: thêm đèn mạn và đèn lái.'], { mid: ['R', 'W'], side: 1, stern: 1, night: lamp(216, 60, 'W'), day: ['cones'], dayExtra: `<path d="M240,104V68" stroke="var(--hullday)" stroke-width="3"/>` + shape.coneUp(240, 88) });
  V('nuc', ['27'], ['Not under command (NUC)', 'Tàu mất khả năng điều động (NUC)'], ['Two red all-round lights; two balls. Sidelights and sternlight only when making way.', 'Hai đèn đỏ; hai quả cầu. Đèn mạn và đèn lái chỉ khi còn trớn.'], { mid: ['R', 'R'], side: 1, stern: 1, day: ['ball', 'ball'] });
  V('ram', ['27'], ['Restricted in ability to manoeuvre (RAM)', 'Tàu bị hạn chế khả năng điều động (RAM)'], ['Red, white, red; ball, diamond, ball. Shown here making way.', 'Đỏ, trắng, đỏ; cầu, thoi, cầu. Hình vẽ lúc còn trớn.'], { mast: 1, aft: 1, mid: ['R', 'W', 'R'], side: 1, stern: 1, day: ['ball', 'diamond', 'ball'] });
  const yard = (y, to, c) => `<path d="M117,${to}V${y}H183V${to}" fill="none" stroke="var(--${c})" stroke-width="2"/>`; // xà ngang treo đèn, dấu hiệu hai mạn
  V('dredge', ['27'], ['Dredging or underwater operations with an obstruction', 'Nạo vét, công việc ngầm có chướng ngại'], ['Red or balls: obstructed side. Green or diamonds: safe side to pass. Shown here not making way.', 'Đỏ hoặc cầu: mạn có chướng ngại. Xanh hoặc thoi: mạn đi qua được. Hình vẽ lúc không còn trớn.'],
    L => ({ mid: ['R', 'W', 'R'], night: yard(50, 85, 'hull') + lamp(116, 64, 'R') + lamp(116, 85, 'R') + lamp(184, 64, 'G') + lamp(184, 85, 'G'), day: ['ball', 'diamond', 'ball'], dayExtra: yard(69, 108, 'hullday') + shape.ball(118, 84) + shape.ball(118, 108) + shape.diamond(182, 84) + shape.diamond(182, 109) }));
  V('dive', ['27'], ['Small vessel engaged in diving', 'Tàu nhỏ phục vụ lặn'], ['Red, white, red; rigid flag “A”, at least 1 m high.', 'Đỏ, trắng, đỏ; bản sao cứng cờ “A” cao ít nhất 1 m.'], { mid: ['R', 'W', 'R'], day: ['flagA'] });
  V('mine', ['27'], ['Mine clearance', 'Tàu rà phá thủy lôi'], ['Lights of a power-driven vessel plus three green lights; three balls by day. Keep 1000 m clear.', 'Đèn của tàu máy cộng ba đèn xanh; ban ngày ba quả cầu. Tránh xa 1000 m.'], { mast: 1, aft: 1, side: 1, stern: 1, night: `<path d="M190,80H242" stroke="var(--hull)" stroke-width="3"/>` + lamp(216, 60, 'G') + lamp(190, 80, 'G') + lamp(242, 80, 'G'), dayExtra: `<path d="M190,60H242" stroke="var(--hullday)" stroke-width="3"/>` + shape.ball(216, 32) + shape.ball(190, 60) + shape.ball(242, 60) });
  V('cbd', ['28'], ['Constrained by draught (CBD)', 'Tàu bị khống chế bởi mớn nước (CBD)'], ['Three red all-round lights; a cylinder.', 'Ba đèn đỏ; một hình trụ.'], { mast: 1, aft: 1, mid: ['R', 'R', 'R'], side: 1, stern: 1, day: ['cylinder'] });
  V('pilot', ['29'], ['Pilot vessel on duty', 'Tàu hoa tiêu đang làm nhiệm vụ'], ['White over red. No day shape is prescribed.', 'Trắng trên đỏ. Quy tắc không quy định dấu hiệu ban ngày.'], { mid: ['W', 'R'], side: 1, stern: 1 });
  V('anchor', ['30'], ['At anchor', 'Tàu neo'], ['Under 50 m: one white light is enough. 100 m or more: deck lights are compulsory.', 'Dưới 50 m: một đèn trắng là đủ. Từ 100 m: bắt buộc chiếu sáng boong.'], { mast: 1, stern: 0, night: lamp(30, 88, 'W'), day: ['ball'], dayX: 216 });
  V('aground', ['30'], ['Aground', 'Tàu mắc cạn'], ['Anchor lights plus two red; three balls.', 'Đèn neo cộng hai đèn đỏ; ba quả cầu.'], { mast: 1, mid: ['R', 'R'], night: lamp(30, 88, 'W'), day: ['ball', 'ball', 'ball'] });
  add('annex2', ['A2', '26'], ['Extra signals of trawlers and purse seiners', 'Tín hiệu bổ sung của tàu lưới kéo và lưới vây'], ['Shown close to other fishing vessels. Purse seine: the two yellow lights flash alternately every second, only when hampered by the gear.', 'Dùng khi đánh bắt gần các tàu cá khác. Lưới vây: hai đèn vàng chớp luân phiên mỗi giây, chỉ khi bị ngư cụ làm vướng.'],
    L => [svg(340, 130, [[['W', 'W'], L('Shooting', 'Thả lưới')], [['W', 'R'], L('Hauling', 'Thu lưới')], [['R', 'R'], L('Net fast', 'Vướng lưới')], [['Y', 'Y'], L('Purse seine', 'Lưới vây')]].map(([c, s], i) => lamp(46 + i * 83, 32, c[0], c[0] === 'Y') + lamp(46 + i * 83, 66, c[1], c[1] === 'Y') + txt(46 + i * 83, 106, s)).join(''))]);
  add('shapes', ['A1', '20'], ['Day shapes and sizes', 'Dấu hiệu ban ngày và kích thước'], ['Black, spaced at least 1.5 m apart.', 'Màu đen, cách nhau ít nhất 1,5 m.'],
    L => [svg(340, 120, [['ball', L('Ball', 'Cầu'), L('Ø ≥ 0.6 m', 'Ø ≥ 0,6 m')], ['coneUp', L('Cone', 'Nón'), L('Ø ≥ 0.6 m', 'Ø ≥ 0,6 m')], ['cylinder', L('Cylinder', 'Trụ'), L('h = 2 Ø', 'cao = 2 Ø')], ['diamond', L('Diamond', 'Thoi'), L('2 cones', '2 nón')]].map(([k, a, b], i) => shape[k](46 + i * 83, 36) + `<g style="--ink:var(--shape)">` + txt(46 + i * 83, 80, a, 'font-weight="700"') + txt(46 + i * 83, 98, b) + '</g>').join(''), 'var(--day)')]);

  /* ---------- Âm hiệu ---------- */
  add('blasts', ['32'], ['Blasts', 'Tiếng còi'], ['Bars are drawn to show short and prolonged blasts.', 'Thanh ngắn là tiếng ngắn, thanh dài là tiếng dài.'], L => sounds(L, [['s', L('Short blast: about 1 s', 'Tiếng ngắn: khoảng 1 giây')], ['l', L('Prolonged blast: 4 to 6 s', 'Tiếng dài: 4 đến 6 giây')]]));
  add('snd34', ['34', '9', '13', '14'], ['Manoeuvring and warning signals', 'Tín hiệu điều động và cảnh báo'], ['For vessels in sight of one another, except the bend signal. The first three may be repeated by an all-round white light: one, two or three flashes.', 'Dùng khi nhìn thấy nhau, trừ tín hiệu khúc cong. Ba tín hiệu đầu có thể lặp lại bằng đèn trắng khắp bốn phía: một, hai hoặc ba chớp.'], L => sounds(L, [
    ['s', L('I am altering my course to starboard', 'Tôi đang đổi hướng sang phải')], ['ss', L('I am altering my course to port', 'Tôi đang đổi hướng sang trái')], ['sss', L('I am operating astern propulsion', 'Tôi đang chạy máy lùi')],
    ['lls', L('Narrow channel: overtaking on your starboard side', 'Luồng hẹp: tôi định vượt bên phải tàu bạn')], ['llss', L('Narrow channel: overtaking on your port side', 'Luồng hẹp: tôi định vượt bên trái tàu bạn')], ['lsls', L('Narrow channel: I agree to be overtaken', 'Luồng hẹp: tôi đồng ý cho vượt')],
    ['sssss', L('Doubt: at least five short and rapid', 'Nghi ngờ: ít nhất năm tiếng ngắn nhanh')], ['l', L('Bend, other vessels may be hidden; same reply', 'Khúc cong, tàu khác có thể bị khuất; trả lời như vậy')]]));
  add('snd35', ['35', '19'], ['Fog signals (restricted visibility)', 'Âm hiệu sương mù (tầm nhìn hạn chế)'], ['Whistle: at least every 2 minutes. Bell: at least every minute.', 'Còi: cứ cách không quá 2 phút phải phát lại. Chuông: cứ cách không quá 1 phút.'], L => sounds(L, [
    ['l', L('Power-driven, making way', 'Tàu máy còn trớn')], ['ll', L('Power-driven, stopped, no way', 'Tàu máy đã ngừng, hết trớn')], ['lss', L('NUC, RAM, CBD, sailing, fishing, towing, pushing', 'NUC, RAM, CBD, buồm, đánh cá, lai kéo, đẩy')], ['lsss', L('Last vessel towed, if manned', 'Tàu bị kéo cuối cùng, nếu có người')],
    ['b', L('At anchor, under 100 m', 'Tàu neo, dưới 100 m')], ['bg', L('At anchor, 100 m or more', 'Tàu neo, từ 100 m')], ['sls', L('At anchor, optional warning', 'Tàu neo, cảnh báo thêm (tùy chọn)')], ['111b111', L('Aground (plus gong if 100 m or more)', 'Tàu mắc cạn (từ 100 m thêm cồng)')], ['ssss', L('Pilot vessel identity, optional', 'Tàu hoa tiêu nhận dạng (tùy chọn)')]]));

  /* ---------- Cấp cứu ---------- */
  const chk = (x, y) => { let s = `<rect x="${x}" y="${y}" width="32" height="32" fill="#fff"/>`; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if ((r + c) % 2 === 0) s += `<rect x="${x + c * 8}" y="${y + r * 8}" width="8" height="8" fill="var(--blue)"/>`; return s; };
  add('distress', ['A4', '37'], ['Distress signals', 'Tín hiệu cấp cứu'], ['Letters match the paragraphs of Annex IV section 1.', 'Chữ cái ứng với các khoản của Annex IV mục 1.'], L => {
    const big = s => txt(50, 42, s, 'font-weight="700" style="font-size:16px"');
    const star = (x, y) => `<path d="M${x},${y - 7}l2,5l5,0l-4,3l2,5l-5,-3l-5,3l2,-5l-4,-3l5,0z" fill="var(--lR)"/>`;
    const it = [
      ['a', L('Gun, 1 min', 'Súng, 1 phút'), `<path d="M22,46h30v-10h26v-8H22z" fill="var(--ink)"/>` + star(86, 32)],
      ['b', L('Fog signal', 'Còi liên tục'), `<path d="M24,30h14l22,-12v40l-22,-12H24z" fill="var(--ink)"/><path d="M68,26q8,12 0,24M76,20q12,18 0,36" stroke="var(--ink)" stroke-width="3" fill="none"/>`],
      ['c', L('Red stars', 'Pháo sao đỏ'), star(50, 18) + star(32, 30) + star(68, 30) + `<path d="M50,62V34" stroke="var(--ink)" stroke-dasharray="3 3"/>`],
      ['d', 'SOS (Morse)', big('··· – – – ···')], ['e', L('Radiotelephony', 'Thoại vô tuyến'), big('MAYDAY')],
      ['f', L('Flags N.C.', 'Cờ N.C.'), chk(14, 22) + ['var(--blue)', '#fff', 'var(--lR)', '#fff', 'var(--blue)'].map((c, i) => `<rect x="54" y="${22 + i * 6.4}" width="32" height="6.4" fill="${c}"/>`).join('')],
      ['g', L('Square flag + ball', 'Cờ vuông + cầu'), `<rect x="36" y="10" width="28" height="28" fill="var(--lY)"/><circle cx="50" cy="52" r="10" fill="var(--ink)"/>`],
      ['h', L('Flames', 'Lửa trên tàu'), `<path d="M50,8q22,22 14,38h-28q-8,-14 6,-24q0,8 6,10q-4,-14 2,-24z" fill="var(--lR)"/><path d="M20,50h60l-8,12H28z" fill="var(--ink)"/>`],
      ['i', L('Red flare', 'Pháo dù, đuốc đỏ'), `<path d="M28,28q22,-28 44,0zM28,28l22,24l22,-24" fill="none" stroke="var(--ink)" stroke-width="2"/>` + star(50, 54)],
      ['j', L('Orange smoke', 'Khói da cam'), `<g fill="var(--orange)"><circle cx="40" cy="38" r="12"/><circle cx="56" cy="28" r="14"/><circle cx="72" cy="18" r="10"/></g><rect x="28" y="48" width="16" height="12" fill="var(--ink)"/>`],
      ['k', L('Arms up, down', 'Giơ, hạ hai tay'), `<circle cx="50" cy="16" r="7" fill="var(--ink)"/><path d="M50,24V46M50,46l-10,16M50,46l10,16M50,30L24,20M50,30L76,20" stroke="var(--ink)" stroke-width="4"/><path d="M50,30L24,42M50,30L76,42" stroke="var(--ink)" stroke-width="2" stroke-dasharray="3 3"/>`],
      ['l', L('VHF 70, MF/HF', 'VHF 70, MF/HF'), big('DSC')], ['m', L('Ship earth station', 'Đài vệ tinh'), big('INMARSAT')], ['n', L('Radio beacon', 'Phao vô tuyến'), big('EPIRB')], ['o', L('Radar transponder', 'Phát đáp radar'), big('SART')]];
    return [svg(340, 500, it.map(([k, s, b], i) => `<g transform="translate(${8 + (i % 3) * 109},${8 + Math.floor(i / 3) * 98})"><rect width="104" height="92" rx="8" fill="var(--hull)" opacity=".55"/>${b}` + txt(52, 82, `(${k}) ${s}`, 'style="font-size:10.5px"') + '</g>').join(''))];
  });
  F.kit = { svg, txt, top, lamp, shape }; // quiz.js dùng chung nét vẽ
  return F;
})();
if (typeof module !== 'undefined') module.exports = { FIGS };
