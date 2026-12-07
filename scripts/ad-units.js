// AdMob の広告ユニット ID（アプリ用のビルドで scripts/build-web.js が読む。アプリには入らない）
// アプリに入るのは、ビルドするプラットフォーム（android / ios）と広告モード（test / production）の
// 組み合わせ 1 つ分だけ（ads-config.js の window.AD_CONFIG）。ほかの組み合わせの ID も、
// それを選び分けるコードもアプリには入れない（iOS の審査で「隠した機能」と見なされないように）
module.exports = {
  android: {
    // Google 公式のテスト用広告ユニット
    test: {
      interstitial: 'ca-app-pub-3940256099942544/1033173712',
      rewarded: 'ca-app-pub-3940256099942544/5224354917',
      banner: 'ca-app-pub-3940256099942544/6300978111',
    },
    // 本番の広告ユニット（AdMob の Android アプリ「さかなへんクイズ」。メディエーションなし）
    production: {
      interstitial: 'ca-app-pub-6411535997477460/3220594000',
      rewarded: 'ca-app-pub-6411535997477460/5542011722',
      banner: 'ca-app-pub-6411535997477460/7159839012',
    },
  },
  ios: {
    test: {
      interstitial: 'ca-app-pub-3940256099942544/4411468910',
      rewarded: 'ca-app-pub-3940256099942544/1712485313',
      banner: 'ca-app-pub-3940256099942544/2934735716',
    },
    // 本番の広告ユニット（AdMob の iOS アプリ「さかなへんクイズ」。メディエーションなし）
    production: {
      interstitial: 'ca-app-pub-6411535997477460/3832985449',
      rewarded: 'ca-app-pub-6411535997477460/1392408958',
      banner: 'ca-app-pub-6411535997477460/6106000383',
    },
  },
};
