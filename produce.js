// 《晚风谷》菜圃和背包共用的手绘图集。
(() => {
  'use strict';

  // 每项为源图的 [左, 上, 宽, 高]。按实际笔触取框，各保留两像素透明边缘。
  // 四列从嫩芽、幼苗、成熟植株到收获物。单图标不区分生长阶段。
  const sprites = {
    tomato:     [[45, 113, 190, 123], [301, 48, 227, 213], [582, 14, 240, 260], [905, 72, 170, 183]],
    carrot:     [[78, 389, 124, 117], [310, 339, 223, 188], [570, 297, 259, 249], [876, 298, 229, 251]],
    cabbage:    [[33, 645, 206, 135], [287, 620, 241, 168], [559, 582, 282, 227], [886, 613, 205, 183]],
    strawberry: [[62, 895, 148, 129], [283, 850, 241, 191], [563, 837, 264, 221], [914, 867, 155, 181]],
    egg:        [[56, 1144, 161, 200]],
    seed:       [[291, 1113, 238, 249]],
    coin:       [[593, 1137, 203, 208]],
    basket:     [[851, 1097, 247, 274]]
  };

  const atlas = new Image();
  const ready = new Promise((resolve, reject) => {
    atlas.onload = () => resolve();
    atlas.onerror = () => reject(new Error('未能载入作物图集 assets/produce.png'));
    atlas.src = window.assetURL('assets/produce.png');
  });

  // 田间按根部对齐，背包按图标底边对齐。直接画源图，避免本地文件的跨域像素读取。
  function draw(ctx, id, stage, cx, bottomY, width, height = width) {
    const frames = sprites[id];
    if (!Array.isArray(frames) || !atlas.naturalWidth || !(width > 0 && height > 0)) return;
    const frame = frames.length === 1 ? frames[0] : frames[stage];
    if (!frame) return;
    const [sx, sy, sw, sh] = frame;
    const scale = Math.min(width / sw, height / sh);
    const w = sw * scale;
    const h = sh * scale;
    ctx.drawImage(atlas, sx, sy, sw, sh, cx - w / 2, bottomY - h, w, h);
  }

  window.Produce = { ready, draw };
})();
