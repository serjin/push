// 화면 모드(라이트/다크)를 페이지가 그려지기 전에 적용
// 사용법: <head> 안, common.css보다 먼저 <script src="theme.js"></script> (defer·async 붙이지 말 것)
// localStorage 'theme'에 'dark'가 저장되어 있으면 다크, 그 외에는 라이트로 시작
(function () {
  let theme = 'light';
  try {
    if (localStorage.getItem('theme') === 'dark') theme = 'dark';
  } catch (e) {
    // 저장소를 못 쓰는 환경이면 라이트 모드
  }
  document.documentElement.setAttribute('data-theme', theme);
})();
