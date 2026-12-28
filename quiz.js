// Luyện tình huống: câu hỏi trắc nghiệm có hoạt hình.
// Mỗi câu: { id, k: khoản luật "15" hoặc "17/a", q: câu hỏi, a: các đáp án, ok: số thứ tự đáp án đúng, why: giải thích, mỗi thứ [Anh, Việt] }.
// Tàu: c màu (own = bạn, oth = tàu kia), x, y vị trí đầu, h hướng mũi (độ), v tốc độ (đơn vị hình mỗi giây),
//   m điều động sau khi hỏi: [từ giây, đến giây, hướng mới, tốc độ mới], tính từ lúc hỏi. meet = [x, y, giây]: đặt tàu sao cho nếu không ai tránh thì gặp nhau ở đó.
// alt: diễn biến khi chọn sai, theo số thứ tự đáp án: m điều động của bạn, o của các tàu kia (bỏ trống = giữ hướng), snd còi, ground: giây mắc cạn, out: hậu quả.
// cur: dòng chảy sang phải (đơn vị hình mỗi giây). ask: giây dừng lại để hỏi, end: giây kết thúc. see: đèn hoặc dấu hiệu bạn nhìn thấy. snd: còi của bạn (s ngắn, l dài).
const QUIZ = (() => {
  const { svg, txt, top, lamp, shape } = FIGS.kit, W = 340, H = 300, DT = .05;
  const LEFT = 'text-anchor="start"', small = 'style="font-size:11px"';
  const rad = d => d * Math.PI / 180;
  const land = 'fill="var(--land)"';
  const fog = '<rect width="340" height="300" rx="10" fill="var(--ink)" opacity=".13"/>';
  const Q = [
    { id: 'bearing', k: '7/d/i', see: 0, bear: 1, snd: 's', ask: 3, end: 11,
      q: ['You take three compass bearings of a power-driven vessel: all are 040°, and the range is decreasing. What do you conclude?', 'Bạn đo phương vị la bàn của một tàu máy ba lần, lần nào cũng 040°, còn khoảng cách giảm dần. Bạn kết luận gì?'],
      a: [['No risk, because the bearing is steady.', 'An toàn, vì phương vị ổn định.'], ['Risk of collision exists.', 'Có nguy cơ đâm va.'], ['It is too early to say, so wait until she is close.', 'Chưa kết luận được, chờ tàu kia tới gần rồi tính.']], ok: 1,
      why: ['Rule 7(d): risk is deemed to exist if the compass bearing of an approaching vessel does not appreciably change. If in doubt, assume the risk exists: Rule 7(a). Here she is on your starboard side, so you give way under Rule 15.', 'Rule 7(d): phương vị la bàn của tàu đang đến gần không thay đổi rõ rệt thì phải coi là có nguy cơ đâm va. Nghi ngờ cũng coi là có: Rule 7(a). Ở đây tàu kia nằm bên mạn phải của bạn nên bạn nhường đường theo Rule 15.'],
      alt: { 0: { out: ['You kept going on a steady bearing, and the two vessels met.', 'Bạn đi tiếp trong khi phương vị không đổi, và hai tàu gặp nhau tại một điểm.'] },
        2: { m: [[2.7, 4, 85]], snd: 's', out: ['You waited, then turned late: she passes far too close.', 'Bạn chờ rồi mới đổi hướng nên quá muộn: hai tàu qua nhau quá gần.'] } },
      s: [{ c: 'own', x: 150, y: 270, h: 0, v: 20, m: [[0, 1.5, 70], [4, 5.5, 0]] }, { c: 'oth', x: 259, y: 140, h: 290, v: 13.7 }] },
    { id: 'headon', k: '14/a', see: 'headon', snd: 's', ask: 3, end: 11,
      q: ['Night. A power-driven vessel is right ahead: her masthead lights are in line and you see both sidelights. What do you do?', 'Ban đêm, một tàu máy ở ngay trước mũi: bạn thấy các đèn cột thẳng hàng và cả hai đèn mạn. Bạn làm gì?'],
      a: [['Alter course to starboard and sound one short blast.', 'Đổi hướng sang phải và phát một tiếng còi ngắn.'], ['Alter course to port and sound two short blasts.', 'Đổi hướng sang trái và phát hai tiếng còi ngắn.'], ['Keep course and speed; the other vessel gives way.', 'Giữ nguyên hướng và tốc độ, tàu kia phải nhường.']], ok: 0,
      why: ['Rule 14(a): each vessel alters to starboard so that they pass port to port. Neither is a stand-on vessel. The whistle signal is in Rule 34(a).', 'Rule 14(a): mỗi tàu đổi hướng sang phải để qua nhau mạn trái đối mạn trái. Không tàu nào là tàu được nhường đường. Tín hiệu còi theo Rule 34(a).'],
      alt: { 1: { m: [[0, 1.2, -38], [3, 4.2, 0]], o: [[[0, 1.2, 218], [3, 4.2, 180]]], snd: 'ss', out: ['She altered to starboard as Rule 14 requires; you altered to port, so both turned to the same side.', 'Tàu kia đổi sang phải đúng Rule 14, còn bạn đổi sang trái, nên hai tàu cùng dồn về một phía.'] },
        2: { out: ['If the other vessel thinks the same, nobody alters course.', 'Nếu tàu kia cũng nghĩ như bạn thì không tàu nào đổi hướng.'] } },
      s: [{ c: 'own', x: 170, y: 288, h: 0, v: 18, m: [[0, 1.2, 38], [3, 4.2, 0]] }, { c: 'oth', x: 170, y: 12, h: 180, v: 18, m: [[0, 1.2, 218], [3, 4.2, 180]] }] },
    { id: 'giveway', k: '15', see: 'red', snd: 's', ask: 3, end: 11, meet: [150, 110, 8],
      q: ['A power-driven vessel is crossing from your starboard side. Risk of collision exists. What do you do?', 'Một tàu máy cắt hướng từ bên mạn phải của bạn, có nguy cơ đâm va. Bạn làm gì?'],
      a: [['Keep course and speed.', 'Giữ nguyên hướng và tốc độ.'], ['Alter to port and pass ahead of her.', 'Đổi hướng sang trái, cắt qua trước mũi tàu kia.'], ['Act early and substantially: alter to starboard and pass astern of her.', 'Hành động sớm và dứt khoát: đổi hướng sang phải, đi qua sau lái tàu kia.']], ok: 2,
      why: ['Rule 15: the vessel with the other on her own starboard side keeps out of the way and avoids crossing ahead. Rule 16: take early and substantial action. Slackening speed or stopping is also possible: Rule 8(e).', 'Rule 15: tàu nào thấy tàu kia ở mạn phải của mình thì nhường đường và tránh cắt qua trước mũi. Rule 16: hành động sớm và dứt khoát. Cũng có thể giảm tốc độ hoặc dừng tàu: Rule 8(e).'],
      alt: { 0: { out: ['She is the stand-on vessel and keeps her course. You did not give way.', 'Tàu kia được nhường nên giữ nguyên hướng, còn bạn không nhường.'] },
        1: { m: [[0, 1.5, -25]], snd: 'ss', out: ['You turned across her bow and stay in her path.', 'Bạn cắt ngang trước mũi và nằm ngay trên đường đi của tàu kia.'] } },
      s: [{ c: 'own', h: 0, v: 20, m: [[0, 1.5, 65], [3.5, 5, 0]] }, { c: 'oth', h: 270, v: 19 }] },
    { id: 'standon', k: '17/a/i', see: 'green', ask: 3, end: 11, meet: [190, 110, 8],
      q: ['A power-driven vessel is crossing from your port side. Risk of collision exists, and she still has ample time to act. What do you do first?', 'Một tàu máy cắt hướng từ bên mạn trái của bạn, có nguy cơ đâm va, và tàu kia còn đủ thời gian để tránh. Trước hết bạn làm gì?'],
      a: [['Alter course to port at once.', 'Đổi hướng sang trái ngay.'], ['Keep course and speed, and watch her closely.', 'Giữ nguyên hướng và tốc độ, theo dõi sát tàu kia.'], ['Stop engines to let her pass.', 'Dừng máy cho tàu kia qua.']], ok: 1,
      why: ['Rule 15 makes her the give-way vessel, so Rule 17(a)(i) requires you to keep your course and speed. Keep a proper look-out: she may fail to act.', 'Theo Rule 15, tàu kia phải nhường, nên Rule 17(a)(i) yêu cầu bạn giữ nguyên hướng đi và tốc độ. Vẫn phải cảnh giới, vì tàu kia có thể không hành động.'],
      alt: { 0: { m: [[0, 1.5, -45]], o: [[[.5, 2, 155]]], snd: 'ss', out: ['She altered to starboard to pass astern of you, but you turned towards the same water.', 'Tàu kia đổi sang phải để qua sau lái bạn, nhưng bạn lại rẽ đúng vào vùng nước đó.'] },
        2: { m: [[0, 1.5, 0, 2]], o: [[[0, 1.5, 135], [4.6, 5.6, 90]]], out: ['She altered to pass astern of you, but you stopped, so the water she counted on is not clear.', 'Tàu kia đổi hướng để qua sau lái bạn, nhưng bạn dừng lại nên vùng nước đó không còn trống.'] } },
      s: [{ c: 'own', h: 0, v: 20 }, { c: 'oth', h: 90, v: 19, m: [[0, 1.5, 155], [4, 5.5, 90]] }] },
    { id: 'late', k: '17/a/ii', see: 'green', snd: 'sssss', ask: 4.5, end: 11, meet: [170, 110, 8],
      q: ['Same crossing: she is on your port side and must give way, but it is now apparent that she is not acting. What do you do?', 'Vẫn tình huống đó: tàu ở mạn trái phải nhường đường, nhưng đã thấy rõ là họ không hành động. Bạn làm gì?'],
      a: [['Sound at least five short, rapid blasts; you may act yourself, but avoid altering to port.', 'Phát ít nhất năm tiếng còi ngắn và nhanh; bạn có thể tự điều động, nhưng tránh đổi hướng sang trái.'], ['Alter to port to pass astern of her.', 'Đổi hướng sang trái để qua sau lái tàu kia.'], ['Keep course and speed whatever happens; you have the right of way.', 'Giữ nguyên hướng và tốc độ đến cùng, vì bạn được nhường đường.']], ok: 0,
      why: ['Rule 34(d): five or more short blasts show doubt. Rule 17(a)(ii) allows you to act; Rule 17(c): do not alter to port for a vessel on your own port side, if the circumstances admit. When she alone cannot avoid collision, you must act: Rule 17(b).', 'Rule 34(d): ít nhất năm tiếng ngắn để báo sự nghi ngờ. Rule 17(a)(ii) cho phép bạn tự điều động; Rule 17(c): nếu hoàn cảnh cho phép, không đổi hướng sang trái đối với tàu ở mạn trái của mình. Khi riêng tàu kia không thể tránh được nữa thì bạn bắt buộc phải hành động: Rule 17(b).'],
      alt: { 1: { m: [[0, 1.5, -45]], o: [[[.4, 1.8, 140]]], snd: 'ss', out: ['She finally altered to starboard while you altered to port: you turned towards each other.', 'Đúng lúc bạn đổi sang trái thì tàu kia mới đổi sang phải: hai tàu quay vào nhau.'] },
        2: { out: ['She never acted. Rule 17(b) required you to act as well.', 'Tàu kia không hề tránh. Rule 17(b) bắt buộc bạn cũng phải hành động.'] } },
      s: [{ c: 'own', h: 0, v: 20, m: [[0, 1.6, 100]] }, { c: 'oth', h: 90, v: 17 }] },
    { id: 'overtake', k: '13/d', see: 'stern', snd: 's', ask: 3, end: 11,
      q: ['Night. You are faster and come up from astern, seeing only her sternlight. Who keeps clear, and until when?', 'Ban đêm, bạn chạy nhanh hơn và tới gần từ phía sau, chỉ thấy đèn lái của tàu kia. Ai phải tránh, và tới khi nào?'],
      a: [['She does, because she is slower.', 'Tàu kia, vì chạy chậm hơn.'], ['You do, but once abeam it becomes a crossing situation.', 'Bạn, nhưng khi lên ngang thì chuyển thành tình huống cắt hướng.'], ['You do, until you are finally past and clear.', 'Bạn, cho tới khi đã hoàn toàn đi qua và ở xa.']], ok: 2,
      why: ['Rule 13(a): the overtaking vessel keeps out of the way. Rule 13(d): a later change of bearing does not make you a crossing vessel.', 'Rule 13(a): tàu vượt phải nhường đường. Rule 13(d): phương vị thay đổi sau đó không biến bạn thành tàu cắt hướng.'],
      alt: { 0: { out: ['The vessel ahead keeps her course and speed, and you run into her stern.', 'Tàu trước giữ nguyên hướng và tốc độ, bạn đâm vào lái tàu đó.'] },
        1: { m: [[0, .9, 45], [1.7, 2.6, 0], [4, 5, -60]], snd: 's', out: ['Once abeam you stopped keeping clear and cut across her bow.', 'Lên ngang rồi bạn không tránh nữa mà cắt vào trước mũi tàu kia.'] } },
      s: [{ c: 'own', x: 165, y: 288, h: 0, v: 27, m: [[0, .9, 55], [1.9, 2.8, 0]] }, { c: 'oth', x: 165, y: 160, h: 0, v: 9 }] },
    { id: 'narrow', k: '9/e/i', see: 0, snd: 'llss', ask: 3, end: 10,
      bg: L => `<path d="M10,0H95V300H10Q0,300 0,290V10Q0,0 10,0zM330,0H250V300H330Q340,300 340,290V10Q340,0 330,0z" ${land}/>`,
      q: ['Narrow channel, vessels in sight. You intend to overtake on her port side, and she must move over to let you pass safely. Which signal do you sound?', 'Trong luồng hẹp, hai tàu nhìn thấy nhau. Bạn định vượt về mạn trái tàu trước, và tàu đó phải tránh thì bạn mới qua an toàn. Bạn phát tín hiệu nào?'],
      a: [['Two prolonged and one short blast.', 'Hai tiếng dài, một tiếng ngắn.'], ['Two prolonged and two short blasts.', 'Hai tiếng dài, hai tiếng ngắn.'], ['One prolonged blast.', 'Một tiếng dài.']], ok: 1,
      why: ['Rule 34(c): two prolonged and two short for her port side; two prolonged and one short for her starboard side. If she agrees she answers prolonged, short, prolonged, short, and only then takes steps to let you pass: Rule 9(e). You remain the overtaking vessel under Rule 13.', 'Rule 34(c): hai dài hai ngắn là vượt về mạn trái, hai dài một ngắn là vượt về mạn phải. Nếu đồng ý, tàu trước trả lời dài, ngắn, dài, ngắn rồi mới tránh cho bạn qua: Rule 9(e). Bạn vẫn là tàu vượt theo Rule 13.'],
      alt: { 0: { m: [[.6, 1.3, -26], [2, 2.7, 0]], o: [[[0, .8, -30], [2, 2.8, 0]]], snd: 'lls', out: ['You signalled her starboard side, so she moved to port, exactly where you are passing.', 'Bạn báo vượt về mạn phải nên tàu trước tránh sang trái, đúng phía bạn đang vượt lên.'] },
        2: { m: [[0, 2, 0, 10]], snd: 'l', out: ['One prolonged blast does not say that you want to overtake. She does not move over, and you have to stay astern.', 'Một tiếng dài không báo ý định vượt. Tàu trước không tránh, bạn phải đi sau.'] } },
      s: [{ c: 'own', x: 182, y: 285, h: 0, v: 26, m: [[.6, 1.3, -26], [2, 2.7, 0]] }, { c: 'oth', x: 198, y: 170, h: 0, v: 10, m: [[0, .8, 28], [2, 2.8, 0]] }] },
    { id: 'bend', k: '9/f', see: 0, snd: 'l', ask: 3, end: 13,
      bg: L => `<rect width="340" height="300" rx="10" ${land}/><path d="M120,300V200A100,100 0 0 1 220,100H340" fill="none" stroke="var(--sea)" stroke-width="104"/>`,
      q: ['You are nearing a bend in a channel where the bank hides other vessels. What do you do?', 'Bạn tới gần khúc cong của luồng, bờ che khuất tàu khác. Bạn làm gì?'],
      a: [['Sound one prolonged blast, keep to the starboard side and navigate with particular caution.', 'Phát một tiếng còi dài, đi sát phía mạn phải và đặc biệt thận trọng.'], ['Sound five short blasts and keep to the middle.', 'Phát năm tiếng ngắn và đi giữa luồng.'], ['Sound one short blast and cut the corner.', 'Phát một tiếng ngắn và đi cắt góc.']], ok: 0,
      why: ['Rule 34(e): one prolonged blast; any vessel approaching from the other side within hearing answers with one prolonged blast. Rule 9(a): keep to the starboard outer limit. Rule 9(f): particular alertness and caution.', 'Rule 34(e): một tiếng dài; tàu đang tới từ phía bên kia, trong tầm nghe, cũng trả lời một tiếng dài. Rule 9(a): đi sát mép ngoài phía mạn phải. Rule 9(f): đặc biệt tỉnh táo và thận trọng.'],
      alt: { 1: { m: [[0, .5, -38], [.7, 7, 90]], snd: 'sssss', out: ['Away from the starboard side, you meet the other vessel head-on in the bend. She did not hear the right signal either.', 'Không đi sát mạn phải nên bạn gặp tàu kia ngay trong khúc cong. Tàu đó cũng không nghe được tín hiệu đúng.'] },
        2: { m: [[0, 2.4, 90]], snd: 's', ground: 2.6, out: ['Cutting the corner puts you on the bank, and nobody knows you are there.', 'Cắt góc làm bạn mắc cạn ở bờ trong, và không ai biết bạn đang ở đó.'] } },
      s: [{ c: 'own', x: 142, y: 300, h: 0, v: 26, m: [[.85, 5.56, 90]] }, { c: 'oth', x: 420, y: 78, h: 270, v: 26, m: [[4.7, 12.07, 180]] }] },
    { id: 'tss', k: '10/c', see: 0, cur: 7, ask: 2.5, end: 12,
      bg: L => `<rect y="138" width="340" height="24" fill="var(--zone)" opacity=".6"/><path d="M0,62H340M0,238H340" stroke="var(--zone)" stroke-width="2" stroke-dasharray="10 6"/><path d="M300,80H262M12,220H50M269,75l-7,5l7,5M43,215l7,5l-7,5" stroke="var(--ink)" stroke-width="2" fill="none" opacity=".6"/>` + txt(332, 154, L('Separation zone', 'Dải phân cách'), 'text-anchor="end" style="font-size:11px"') + '<path d="M14,26H64M56,20l8,6l-8,6" stroke="var(--own)" stroke-width="3" fill="none"/>' + txt(14, 46, L('Current', 'Dòng chảy'), LEFT + ' ' + small),
      q: ['You are obliged to cross the lanes of a traffic separation scheme, with a current setting along them. How do you cross?', 'Bạn buộc phải cắt ngang các tuyến của hệ thống phân luồng (TSS), có dòng chảy dọc theo tuyến. Cắt thế nào?'],
      a: [['At a small angle, to go with the flow.', 'Cắt xiên góc nhỏ cho xuôi dòng giao thông.'], ['Keep the track over the ground at right angles, whatever the heading.', 'Giữ vết đi trên mặt đất vuông góc, mũi tàu hướng nào cũng được.'], ['On a heading as nearly as practicable at right angles to the traffic flow.', 'Giữ mũi tàu càng gần vuông góc với dòng giao thông càng tốt.']], ok: 2,
      why: ['Rule 10(c) speaks of the heading, not the track over the ground, so do not crab to correct for the current. Crossing gives no priority: Rule 10(a) keeps the other Rules in force. A small angle is for joining or leaving a lane: Rule 10(b).', 'Rule 10(c) tính theo mũi tàu (heading), không theo vết đi trên mặt đất, nên không bù dòng chảy làm lệch mũi. Cắt ngang không được ưu tiên gì: theo Rule 10(a), các Quy tắc khác vẫn áp dụng. Góc nhỏ chỉ dùng khi nhập hoặc rời tuyến: Rule 10(b).'],
      alt: { 0: { m: [[0, 1, 62]], out: ['At a small angle you stay in the lanes much longer, and other vessels cannot tell whether you are crossing or following the lane.', 'Cắt xiên thì bạn ở trong tuyến lâu hơn nhiều, tàu khác khó biết bạn đang cắt ngang hay đi theo tuyến.'] },
        1: { m: [[0, 1, -18.6]], out: ['The track is at right angles, but your heading is not: vessels in the lane see a misleading aspect, and you cross more slowly.', 'Vết đi thì vuông góc nhưng mũi tàu thì không: tàu trong tuyến nhìn góc mạn của bạn dễ hiểu sai, và bạn cắt qua chậm hơn.'] } },
      s: [{ c: 'own', x: 60, y: 285, h: 0, v: 22 }, { c: 'oth', x: 170, y: 200, h: 90, v: 12 }, { c: 'oth', x: 330, y: 100, h: 270, v: 16 }] },
    { id: 'sailpower', k: '18/a', see: 0, ask: 3, end: 13, meet: [170, 120, 8],
      q: ['Open sea. You are power-driven. A sailing vessel is crossing from your port side with risk of collision. Who gives way?', 'Ngoài biển rộng, bạn là tàu máy. Một tàu buồm cắt hướng từ mạn trái của bạn, có nguy cơ đâm va. Ai nhường?'],
      a: [['She does, because you are on her starboard side.', 'Tàu buồm, vì bạn ở bên mạn phải của họ.'], ['You do, because a power-driven vessel gives way to a sailing vessel.', 'Bạn, vì tàu máy phải nhường tàu buồm.'], ['Both alter course to starboard.', 'Cả hai cùng đổi hướng sang phải.']], ok: 1,
      why: ['Rule 18(a): a power-driven vessel underway keeps out of the way of a sailing vessel. Rule 15 applies only between two power-driven vessels. Exceptions: Rules 9, 10 and 13, for example when the sailing vessel is overtaking you. Here you slow down and let her pass ahead.', 'Rule 18(a): tàu máy đang hành trình phải nhường tàu buồm. Rule 15 chỉ áp dụng giữa hai tàu máy. Ngoại lệ: Rule 9, 10 và 13, ví dụ khi tàu buồm đang vượt bạn. Ở đây bạn giảm tốc độ, để tàu buồm qua trước mũi.'],
      alt: { 0: { out: ['The sailing vessel is the stand-on vessel and keeps her course.', 'Tàu buồm được nhường nên giữ nguyên hướng đi.'] },
        2: { m: [[0, 1.5, 25]], snd: 's', out: ['She has no duty to alter and keeps her course. Your turn takes you across her bow.', 'Tàu buồm không có nghĩa vụ đổi hướng nên giữ nguyên. Bạn rẽ phải thành ra cắt trước mũi tàu buồm.'] } },
      s: [{ c: 'own', h: 0, v: 20, m: [[0, 1.5, 0, 5], [6.5, 8, 0, 20]] }, { c: 'oth', h: 90, v: 15, sail: 1 }] },
    { id: 'ram', k: '18/a', see: 'ram', snd: 's', ask: 3, end: 11,
      q: ['By day, the vessel ahead shows three shapes in a vertical line: ball, diamond, ball. What is she, and what do you do?', 'Ban ngày, tàu phía trước trưng ba dấu hiệu xếp dọc: cầu, thoi, cầu. Đó là tàu gì, và bạn làm gì?'],
      a: [['Restricted in her ability to manoeuvre: you keep out of her way.', 'Tàu bị hạn chế khả năng điều động (RAM): bạn nhường đường.'], ['Aground: you may pass close to her.', 'Tàu mắc cạn: có thể đi sát bên.'], ['Constrained by her draught: she gives way to you.', 'Tàu bị khống chế bởi mớn nước (CBD): tàu đó nhường bạn.']], ok: 0,
      why: ['Rule 27(b): ball, diamond, ball means restricted in her ability to manoeuvre. Rule 18(a): you keep out of her way. A vessel aground shows three balls (Rule 30); constrained by draught, a cylinder (Rule 28).', 'Rule 27(b): cầu, thoi, cầu là tàu bị hạn chế khả năng điều động. Rule 18(a): bạn phải nhường đường. Tàu mắc cạn trưng ba quả cầu (Rule 30); tàu bị khống chế bởi mớn nước trưng hình trụ (Rule 28).'],
      alt: { 1: { m: [[0, .7, 12], [1.6, 2.3, 0]], snd: 's', out: ['You pass much too close to a vessel that cannot get out of your way, perhaps with divers or gear in the water.', 'Bạn đi quá sát một tàu không thể tránh bạn, có thể đang có thợ lặn hoặc thiết bị dưới nước.'] },
        2: { out: ['She cannot get out of your way.', 'Tàu đó không có khả năng tránh bạn.'] } },
      s: [{ c: 'own', x: 170, y: 285, h: 0, v: 20, m: [[0, 1.2, 45], [3, 4.2, 0]] }, { c: 'oth', x: 172, y: 105, h: 270, v: 3 }] },
    { id: 'sails', k: '12/a/i', see: 0, ask: 3, end: 11, meet: [170, 90, 8],
      bg: L => '<path d="M170,8V34M165,27l5,7l5,-7" stroke="var(--ink)" stroke-width="3" fill="none"/>' + txt(170, 50, L('Wind', 'Gió')),
      q: ['You are under sail with the wind on your port side. Another sailing vessel approaches with the wind on her starboard side. Who gives way?', 'Bạn chạy buồm, ăn gió mạn trái. Một tàu buồm khác tới gần, ăn gió mạn phải. Ai nhường?'],
      a: [['She does, because she is on your starboard side.', 'Tàu kia, vì nằm bên mạn phải của bạn.'], ['Nobody; Rule 12 does not cover this.', 'Không ai, Rule 12 không quy định trường hợp này.'], ['You do, because you have the wind on the port side.', 'Bạn, vì bạn ăn gió mạn trái.']], ok: 2,
      why: ['Rule 12(a)(i): when each has the wind on a different side, the vessel with the wind on the port side keeps out of the way. With the wind on the same side, the windward vessel keeps out of the way: Rule 12(a)(ii).', 'Rule 12(a)(i): hai tàu ăn gió khác mạn thì tàu ăn gió mạn trái phải nhường. Nếu ăn gió cùng mạn thì tàu ở trên gió nhường: Rule 12(a)(ii).'],
      alt: { 0: { out: ['She has the wind on her starboard side, so she is the stand-on vessel and keeps her course.', 'Tàu kia ăn gió mạn phải nên được nhường và giữ nguyên hướng.'] },
        1: { out: ['Rule 12 does cover this. Nobody gave way.', 'Rule 12 có quy định. Không tàu nào nhường.'] } },
      s: [{ c: 'own', h: 50, v: 16, sail: 1, m: [[0, 1.5, 110], [5, 6.5, 50]] }, { c: 'oth', h: 310, v: 16, sail: -1 }] },
    { id: 'fogradar', k: '19/d/i', see: 0, ask: 3, end: 11, meet: [150, 110, 8], fog: 1,
      q: ['Fog. By radar alone you detect a vessel forward of your beam, on the port bow. She is not being overtaken, and risk of collision exists. What do you do?', 'Sương mù, bạn chỉ phát hiện bằng radar một tàu ở phía trước chính ngang, bên mũi trái. Tàu đó không phải tàu bị bạn vượt, và có nguy cơ đâm va. Bạn làm gì?'],
      a: [['Keep course and speed, because she is on your port side.', 'Giữ nguyên hướng và tốc độ, vì tàu kia ở mạn trái.'], ['Act in ample time; if you alter course, avoid altering to port.', 'Hành động kịp thời; nếu đổi hướng thì tránh đổi sang trái.'], ['Alter to port to pass astern of her.', 'Đổi hướng sang trái để qua sau lái tàu kia.']], ok: 1,
      why: ['Rule 19(d): act in ample time and, so far as possible, do not alter to port for a vessel forward of the beam. Vessels not in sight of one another have no stand-on vessel: Rule 17 does not apply.', 'Rule 19(d): hành động kịp thời và trong chừng mực có thể, không đổi hướng sang trái đối với tàu ở phía trước chính ngang. Khi không nhìn thấy nhau thì không có tàu nào là tàu được nhường đường: Rule 17 không áp dụng.'],
      alt: { 0: { out: ['When vessels are not in sight of one another in fog, there is no stand-on vessel. The other vessel may not have detected you.', 'Khi không nhìn thấy nhau trong sương mù thì không có tàu nào được nhường đường. Tàu kia có thể chưa phát hiện ra bạn.'] },
        2: { m: [[0, 1.6, -50]], o: [[[0, 1.6, 165]]], out: ['The other vessel altered to starboard as Rule 19(d) suggests, and you altered to port: you turned towards each other.', 'Tàu kia đổi sang phải theo hướng của Rule 19(d), còn bạn đổi sang trái: hai tàu quay vào nhau.'] } },
      s: [{ c: 'own', h: 0, v: 18, m: [[0, 1.6, 95]] }, { c: 'oth', h: 100, v: 15, blip: 1 }] },
    { id: 'fogsound', k: '19/e', see: 0, ask: 3, end: 13, meet: [170, 100, 8.75], fog: 1,
      q: ['Fog. You hear a fog signal apparently forward of your beam and have not determined that there is no risk of collision. What does Rule 19(e) require?', 'Sương mù, bạn nghe tín hiệu sương mù dường như ở phía trước chính ngang, và chưa xác định được là không có nguy cơ đâm va. Rule 19(e) yêu cầu gì?'],
      a: [['Reduce speed to the minimum that keeps you on course, and if necessary take all way off.', 'Giảm tốc độ đến mức tối thiểu đủ giữ hướng, nếu cần thì phá hết trớn.'], ['Keep speed to clear the area quickly.', 'Giữ tốc độ để ra khỏi khu vực cho nhanh.'], ['Alter course towards the sound to find the vessel.', 'Đổi hướng về phía có tiếng còi để tìm tàu.']], ok: 0,
      why: ['Rule 19(e): reduce to the minimum speed at which you can keep your course, take all way off if necessary, and navigate with extreme caution until the danger is over. Keep sounding your own fog signal: Rule 35.', 'Rule 19(e): giảm đến tốc độ tối thiểu còn giữ được hướng, cần thì phá hết trớn, và hết sức thận trọng cho đến khi hết nguy hiểm. Vẫn phát âm hiệu sương mù của mình: Rule 35.'],
      alt: { 1: { out: ['You reach the crossing point at full speed, with no time to react.', 'Bạn tới điểm cắt nhau với tốc độ cao, không còn thời gian xử lý.'] },
        2: { m: [[0, 1.5, 25]], out: ['The direction of sound in fog is unreliable, and you steered into the danger.', 'Hướng nghe tiếng còi trong sương mù không đáng tin, và bạn đã lái thẳng vào chỗ nguy hiểm.'] } },
      s: [{ c: 'own', h: 0, v: 20, m: [[0, 2, 0, 4]] }, { c: 'oth', h: 270, v: 14, blip: 2 }] }
  ];
  for (const q of Q) if (q.meet) for (const s of q.s) { const [mx, my, tc] = q.meet; s.x = mx - Math.sin(rad(s.h)) * s.v * tc; s.y = my + Math.cos(rad(s.h)) * s.v * tc; }
  const alt = (q, a) => a === undefined || a === q.ok ? null : q.alt[a];
  // Đường đi của từng tàu khi chọn đáp án a. res: 'hit' chạm nhau, 'close' quá gần, 'ground' mắc cạn, '' an toàn; end: giây kết thúc
  const memo = {};
  function run(q, a) {
    const w = alt(q, a), key = q.id + (w ? a : ''); if (memo[key]) return memo[key];
    const tr = q.s.map((s, i) => {
      let { x, y, h, v } = s; const out = [], m = ((w ? i ? (w.o || [])[i - 1] : w.m : s.m) || []).map(([a, b, h1, v1]) => ({ a: q.ask + a, b: q.ask + b, h1, v1 }));
      for (let i = 0; i <= Math.round(q.end / DT); i++) {
        out.push([x, y, h]);
        const t = i * DT, k = m.find(k => t >= k.a - 1e-9 && t < k.b - 1e-9);
        if (k) { const f = Math.min(1, DT / (k.b - t)); h += (k.h1 - h) * f; if (k.v1 !== undefined) v += (k.v1 - v) * f; }
        x += (Math.sin(rad(h)) * v + (q.cur || 0)) * DT; y -= Math.cos(rad(h)) * v * DT;
      }
      return out;
    });
    let min = 1e9, near = 0, end = q.end, res = ''; // near: giây hai tàu gần nhau nhất
    for (let i = Math.round(q.ask / DT); i < tr[0].length; i++) {
      const d = Math.min(...tr.slice(1).map(o => Math.hypot(o[i][0] - tr[0][i][0], o[i][1] - tr[0][i][1])));
      if (d < min) { min = d; near = i * DT; }
      if (min < 20) { end = i * DT; res = 'hit'; break; }
    }
    if (w && w.ground) { near = end = q.ask + w.ground; res = 'ground'; } else if (!res && min < 38) { res = 'close'; end = Math.min(end, near + 1.5); }
    return memo[key] = { tr, end, res, min, near };
  }
  const SEE = { // cụm đèn hoặc dấu hiệu nhìn thấy, tâm (0, 0)
    headon: lamp(0, -20, 'W') + lamp(0, -1, 'W') + lamp(-20, 16, 'G') + lamp(20, 16, 'R'),
    red: lamp(-20, -4, 'W') + lamp(18, -18, 'W') + lamp(-6, 15, 'R'),
    green: lamp(20, -4, 'W') + lamp(-18, -18, 'W') + lamp(6, 15, 'G'),
    stern: lamp(0, 0, 'W'),
    ram: `<g transform="scale(.8)">${shape.ball(0, -26) + shape.diamond(0, 0) + shape.ball(0, 26)}</g>`
  };
  const see = (q, L) => q.see ? `<g transform="translate(8,8)"><rect width="88" height="84" rx="8" fill="${q.see === 'ram' ? 'var(--day)' : '#000'}" stroke="var(--ink)" stroke-opacity=".5"/><g transform="translate(44,34)">${SEE[q.see]}</g>` + txt(44, 77, L('You see', 'Bạn thấy'), `style="font-size:11px${q.see === 'ram' ? ';fill:var(--shape)' : ''}"`) + '</g>' : '';
  const snd = (c, L) => { let x = 12; return `<g data-snd>` + txt(12, 268, L('Your whistle', 'Còi của bạn'), LEFT + ' ' + small) + [...c].map(c => { const w = c === 's' ? 9 : 34, r = `<rect x="${x}" y="276" width="${w}" height="11" rx="3" fill="var(--go)"/>`; x += w + 6; return r; }).join('') + '</g>'; };
  // Hình của tàu, mũi hướng lên; blip: 1 = vết radar, 2 = tiếng còi trong sương
  const ship = s => s.blip ? `<circle r="9" fill="var(--oth)"/><circle r="17" fill="none" stroke="var(--oth)" stroke-width="2" ${s.blip === 2 ? 'stroke-dasharray="5 4"' : ''}/>` + (s.blip === 2 ? '<circle r="26" fill="none" stroke="var(--oth)" stroke-width="2" stroke-dasharray="5 4" opacity=".6"/>' : '')
    : top(0, 0, 0, s.c, .72) + (s.sail ? `<path d="M0,-8Q${s.sail * 11},3 ${s.sail * 4},15" stroke="var(--ink)" stroke-width="3" fill="none"/>` : '');
  const RES = { hit: ['Collision', 'Đâm va'], close: ['Too close', 'Quá gần'], ground: ['Aground', 'Mắc cạn'] };
  const horn = (q, a) => { const w = alt(q, a); return w ? w.snd : q.snd; };
  const draw = (q, L, a) => svg(W, H, (q.bg ? q.bg(L) : '') + (q.fog ? fog : '') +
    q.s.map(s => `<polyline data-tr fill="none" stroke="var(--${s.c})" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>`).join('') + (q.bear ? '<path data-bear stroke="var(--ink)" stroke-dasharray="4 4" fill="none"/>' : '') +
    q.s.map(s => `<g data-sh>${ship(s)}</g>`).join('') + `<g data-me>${txt(0, 0, L('You', 'Bạn'), LEFT + ' font-weight="700"')}</g>` + see(q, L) + (horn(q, a) ? snd(horn(q, a), L) : '') +
    (run(q, a).res ? `<g data-res visibility="hidden"><circle r="26" fill="none" stroke="var(--lR)" stroke-width="3" stroke-dasharray="6 5"/><rect x="-42" y="-52" width="84" height="22" rx="6" fill="var(--lR)"/>` + txt(0, -37, L(...RES[run(q, a).res]), 'font-weight="700" style="fill:#000"') + '</g>' : ''));
  // Đưa hình tới giây t của diễn biến khi chọn đáp án a
  function show(q, el, t, a) {
    const n = v => v.toFixed(1), r = run(q, a), k = Math.min(r.tr[0].length - 1, Math.round(t / DT)), $ = s => el.querySelector(`[data-${s}]`), all = s => el.querySelectorAll(`[data-${s}]`);
    r.tr.forEach((p, i) => {
      all('sh')[i].setAttribute('transform', `translate(${n(p[k][0])},${n(p[k][1])}) rotate(${n(p[k][2])})`);
      all('tr')[i].setAttribute('points', p.filter((_, j) => j <= k && j % 4 === 0).map(c => n(c[0]) + ',' + n(c[1])).join(' '));
    });
    const [x, y] = r.tr[0][k];
    $('me').setAttribute('transform', `translate(${n(x > 295 ? x - 42 : x + 18)},${n(y + 16)})`);
    if (q.bear) $('bear').setAttribute('d', [0, 1.5, 3].filter(b => b <= t + .01).map(b => r.tr.map((p, i) => (i ? 'L' : 'M') + p[Math.round(b / DT)].slice(0, 2).map(n).join(',')).join('')).join(''));
    if ($('snd')) $('snd').setAttribute('visibility', t > q.ask + .01 ? 'visible' : 'hidden');
    if ($('res')) {
      const c = r.tr[0][Math.round(r.near / DT)];
      $('res').setAttribute('transform', `translate(${n(Math.min(290, Math.max(50, c[0])))},${n(Math.max(62, c[1]))})`);
      $('res').setAttribute('visibility', t >= r.near - .01 ? 'visible' : 'hidden');
    }
  }
  return Object.assign(Q, { draw, show, run });
})();
if (typeof module !== 'undefined') module.exports = { QUIZ };
