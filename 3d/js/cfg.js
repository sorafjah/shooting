// 調整値はここにまとめる
export const VERSION='2026-12-29a';
export const CFG={
  ship:{limX:10,limY:5.2,follow:16,keySpeed:17,radius:.75,shield:5,inv:1.8,touchGain:1.9},
  shot:{rate:7.5,speed:135,assist:7.5},        // assist=じどうねらいの広さ
  beam:{time:2.6,dps:95,radius:6,start:.55,perGem:.035},
  world:{cruise:62,boss:42,warp:190},
  ebullet:{speed:25,hit:.5},                    // 敵の弾の速さと当たりの大きさ
  hp:{rock:3,dart:3,eye:12,mine:2,tank:42,boss:[640,950,1450]},
  combo:{keep:2.6},
  continueSec:10,
  stars:[40000,70000,88000],                      // 結果の星（てん）
};
