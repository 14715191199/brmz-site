/* 通行神煞（标签层，15 项）。只作标注，不参与旺衰、格局、用神的判断。
   起例按通行查法：干系以日干为主、部分兼看年干；支系看年支与日支；空亡看日柱旬空。
   同一神煞的不同参考点各出一条，basis 写明起例依据，不合并。
   返回 [{ name, basis, hits:['年'|'月'|'日'|'时'], kind: 1 吉 / -1 凶 / 0 中 }]。 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.ShenshaCommon = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var POS = ['年', '月', '日', '时'];
  var GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
  // 下标＝十干序
  var BY_STEM = {
    天乙贵人: ['丑未', '子申', '亥酉', '亥酉', '丑未', '子申', '丑未', '午寅', '卯巳', '卯巳'],
    文昌贵人: ['巳', '午', '申', '酉', '申', '酉', '亥', '子', '寅', '卯'],
    禄神:     ['寅', '卯', '巳', '午', '巳', '午', '申', '酉', '亥', '子'],
    羊刃:     ['卯', '', '午', '', '午', '', '酉', '', '子', '']        // 只取阳干
  };
  // 下标＝三合局：申子辰 / 寅午戌 / 巳酉丑 / 亥卯未
  var JU = ['申子辰', '寅午戌', '巳酉丑', '亥卯未'];
  var BY_TRIAD = { 桃花: '酉卯午子', 驿马: '寅申亥巳', 华盖: '辰戌丑未', 将星: '子午酉卯', 亡神: '亥巳申寅', 劫煞: '巳亥寅申' };
  // 下标＝三会方：亥子丑 / 寅卯辰 / 巳午未 / 申酉戌
  var FANG = ['亥子丑', '寅卯辰', '巳午未', '申酉戌'];
  var GU = '寅巳申亥', GUA = '戌丑辰未';
  var KIND = { 天乙贵人: 1, 文昌贵人: 1, 禄神: 1, 将星: 1, 红鸾: 1, 天喜: 1, 羊刃: -1, 亡神: -1, 劫煞: -1, 孤辰: -1, 寡宿: -1 };
  function groupOf(list, z) { for (var i = 0; i < 4; i++) if (list[i].indexOf(z) >= 0) return i; return -1; }

  function calcShenSha(g, z) {
    var out = [];
    function add(name, basis, targets, skip) {
      if (!targets) return;
      var hits = POS.filter(function (p) { return p !== skip && targets.indexOf(z[p]) >= 0; });
      if (hits.length) out.push({ name: name, basis: basis, hits: hits, kind: KIND[name] || 0 });
    }
    ['天乙贵人', '文昌贵人', '禄神', '羊刃'].forEach(function (n) { add(n, '日干', BY_STEM[n][GAN.indexOf(g.日)]); });
    ['天乙贵人', '文昌贵人'].forEach(function (n) { add(n, '年干', BY_STEM[n][GAN.indexOf(g.年)]); });
    [['年支', z.年], ['日支', z.日]].forEach(function (b) {
      var k = groupOf(JU, b[1]);
      Object.keys(BY_TRIAD).forEach(function (n) { add(n, b[0], BY_TRIAD[n].charAt(k)); });
    });
    var y = ZHI.indexOf(z.年), luan = ZHI.charAt((3 - y + 12) % 12), xi = ZHI.charAt((9 - y + 12) % 12), f = groupOf(FANG, z.年);
    add('红鸾', '年支', luan); add('天喜', '年支', xi);
    add('孤辰', '年支', GU.charAt(f)); add('寡宿', '年支', GUA.charAt(f));
    // 日柱旬空：旬首之支起数十位，余下两支为空；日柱自身不论
    var head = (ZHI.indexOf(z.日) - GAN.indexOf(g.日) + 12) % 12;
    add('空亡', '日柱旬', ZHI.charAt((head + 10) % 12) + ZHI.charAt((head + 11) % 12), '日');
    return out;
  }
  return { VERSION: 'shensha-common-1.0.0', calcShenSha: calcShenSha };
});
