// 《晚风谷》角色逐帧动画。所有动作按脚底定位，转身时绕相同锚点镜像。
(() => {
  'use strict';
  const people = new Image();
  const animals = new Image();
  function load(image, file) {
    return new Promise((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('未能载入角色图集 ' + file));
      image.src = window.assetURL(file);
    });
  }
  const ready = Promise.all([
    load(people, 'assets/actors-people.png'),
    load(animals, 'assets/actors-animals.png')
  ]);

  // 源图像素 [左, 上, 右, 下, 锚点X, 地面Y, 等效站立高度]。
  // 锚点跟随重心，避免按外框居中导致跑步和蹲下时人物来回漂移。
  const frames = {
    // 站立、迈步、换重心、反向迈步、换重心、蹲下
    boy: [
      [  40,  10,  196, 490,  116, 481, 463],
      [ 232,  20,  512, 481,  367, 471, 453],
      [ 535,  16,  712, 485,  617, 476, 453],
      [ 726,  24, 1032, 485,  873, 475, 453],
      [1050,  23, 1223, 481, 1127, 472, 448],
      [1261, 167, 1527, 484, 1345, 473, 463]
    ],
    girl: [
      [  48, 515,  190, 1005,  116, 995, 470],
      [ 225, 525,  512, 1001,  366, 991, 466],
      [ 535, 521,  712, 1002,  617, 992, 465],
      [ 723, 529, 1032, 1001,  870, 991, 464],
      [1043, 528, 1222, 1001, 1127, 991, 461],
      [1261, 676, 1521, 1002, 1343, 992, 470]
    ],
    // 站立、四帧跑动、坐下、趴下、打哈欠、睡觉。腾空时四足离地。
    dog: [
      [   9,   6,  394, 307,  196, 297, 282],
      [ 397,  38,  842, 279,  625, 287, 282],
      [ 845,  18, 1239, 305, 1040, 296, 277],
      [   5, 347,  401, 591,  208, 593, 282],
      [ 407, 327,  835, 609,  621, 600, 276],
      [ 873, 305, 1197, 621, 1055, 615, 300],
      [   5, 619,  415, 865,  204, 854, 288],
      [ 417, 619,  836, 865,  622, 854, 288],
      [ 843, 676, 1247, 864, 1044, 853, 288]
    ],
    // 站立、抬脚、啄食
    hen: [
      [  33, 893,  370, 1239,  200, 1229, 326],
      [ 437, 893,  791, 1237,  605, 1227, 326],
      [ 870, 895, 1208, 1230, 1028, 1220, 326]
    ]
  };

  function pose(kind, action, t) {
    if (kind === 'hen') {
      if (action === 'walk') return Math.floor(t * 7) % 2;
      if (action === 'work') return t % 0.65 < 0.4 ? 2 : 0;
      if (action === 'idle' && (t % 5 < 0.3 || Math.abs(t % 5 - 0.8) < 0.18)) return 2;
      return 0;
    }
    if (kind === 'dog') {
      if (action === 'walk') return 1 + Math.floor(t * 9) % 4;
      if (action === 'work') return 5;
      if (action === 'rest') {
        const time = t % 12;
        if (time < 1.1 || time > 11) return 6;
        if (time < 1.95) return 7;
        return time < 2.7 ? 6 : 8;
      }
      return 0;
    }
    if (action === 'walk') return 1 + Math.floor(t * 6.5) % 4;
    return action === 'work' || action === 'rest' ? 5 : 0;
  }

  // t 以秒为单位，可传动作开始后经过的时间。height 始终为站立高度。
  function draw(ctx, kind, footX, footY, height, action = 'idle', direction = 1, t = 0) {
    const sheet = kind === 'boy' || kind === 'girl' ? people : animals;
    if (!sheet.naturalWidth || !Array.isArray(frames[kind]) || !(height > 0)) return;
    const frame = pose(kind, action, Math.max(0, t));
    const [left, top, right, bottom, x, y, unit] = frames[kind][frame];
    const k = height / unit;
    const w = right - left;
    const h = bottom - top;
    ctx.save();
    ctx.translate(footX, footY);
    if (direction < 0) ctx.scale(-1, 1);
    ctx.drawImage(sheet, left, top, w, h, (left - x) * k, (top - y) * k, w * k, h * k);
    ctx.restore();
  }
  window.Actors = {ready, draw};
})();
