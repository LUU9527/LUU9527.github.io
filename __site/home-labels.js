/* Homepage work-strip labels.
   The strip is painted into a 2D canvas from the hidden "Strip Data" DOM,
   so patch fillText before the Framer module runs. Images are untouched. */
(function () {
  const TITLES = {
    'ARROYO CYCLE WORKS': '多功能便携音响',
    'SORREL AUDIO': '木制蓝牙耳机',
    'BRAMBLE ROBOTICS': '太阳能户外灯',
    'LANTERN HALL': '智能窗帘',
    'COLDFRAME ENERGY': '户外音响',
    'TILLER & VINE': 'HIFI耳机',
    'CASA ONDINA': '暴力吹风机',
    'SALTGRASS SWIM': '个人练习'
  };
  const CATEGORIES = new Set([
    'E-COMMERCE', 'PRODUCT', 'STARTUP', 'CULTURE',
    'CLIMATE', 'HOSPITALITY'
  ]);

  function replacement(raw) {
    const key = String(raw).trim().toUpperCase();
    if (CATEGORIES.has(key)) return 'PRODUCT';
    if (TITLES[key]) return TITLES[key];

    // The canvas truncates wide titles before drawing, e.g. "ARROYO CYCLE WOR…".
    const stem = key.replace(/(?:\.{2,}|…)+\s*$/, '').trim();
    if (stem.length >= 6) {
      for (const [oldTitle, label] of Object.entries(TITLES)) {
        if (oldTitle.startsWith(stem)) return label;
      }
    }
    return null;
  }

  const proto = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (!proto || proto.__goboWorkLabels) return;
  const HAN = /[\u4e00-\u9fff]/;
  const originalFillText = proto.fillText;

  proto.fillText = function (text, ...args) {
    const label = replacement(text);
    const output = label === null ? text : label;
    if (HAN.test(String(output)) && this.font.indexOf('MiSans CJK') === -1) {
      this.font = this.font.replace(/(\d+(?:\.\d+)?px)\s+/, '$1 "MiSans CJK", ');
    }
    return originalFillText.call(this, output, ...args);
  };

  proto.__goboWorkLabels = true;
})();
