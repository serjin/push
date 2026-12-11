// 모든 페이지 공통: Supabase 클라이언트 + 헤더
// 사용법: supabase-js CDN 스크립트 다음에 <script src="common.js"></script>

const SUPABASE_URL = 'https://bzupxkmthuqjvcvbcfrq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_P5MQw_kaPBX3A3xDFZHdDg_AGnYlmh-';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// 로그인 상태 읽기: 모든 화면이 이 함수 하나로 같은 방법(getSession)으로 읽음
// 로그인 안 했거나 세션을 못 읽으면(예: "Auth session missing!") 오류 대신 null → 손님으로 처리
async function getCurrentSession() {
  try {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) return null;
    return (data && data.session) || null;
  } catch (e) {
    return null;
  }
}

// "Auth session missing!" 은 로그인 안 한 상태라는 뜻 → 오류로 보여주지 않음
function isAuthSessionMissing(error) {
  if (!error) return false;
  return error.name === 'AuthSessionMissingError' ||
    String(error.message || '').toLowerCase().includes('auth session missing');
}

// 화면에 보여줄 오류 문구 (세션 없음 오류는 빈 문자열 → 보여주지 않음)
function visibleErrorMessage(error) {
  if (!error || isAuthSessionMissing(error)) return '';
  return error.message || '오류가 발생했습니다';
}

// 관리자: 남의 글도 수정·삭제 버튼이 보임
// (화면 표시용일 뿐, 실제 권한은 Supabase 정책에서 정해짐)
// (이메일 방식: 공지사항 화면에서 아직 사용 중)
const ADMIN_EMAIL = 'serjin@naver.com';
function isAdminEmail(session) {
  const email = session && session.user && session.user.email;
  return !!email && email.toLowerCase() === ADMIN_EMAIL;
}

// 작성자 이름: 회원가입 때 받은 이름(user_metadata.name), 없으면 이메일의 @ 앞부분
// session 또는 session.user 를 넘기면 됨. 로그인 안 했으면 null
function getAuthorName(sessionOrUser) {
  const user = sessionOrUser && (sessionOrUser.user || sessionOrUser);
  if (!user) return null;
  const name = user.user_metadata && typeof user.user_metadata.name === 'string'
    ? user.user_metadata.name.trim()
    : '';
  if (name) return name;
  const email = user.email || '';
  return email.split('@')[0] || null;
}

// 관리자 확인: admins 테이블에 로그인한 사람의 user_id 줄이 있는지 조회
// admins는 자기 줄만 읽을 수 있으므로 1줄이면 관리자, 0줄이면 아님
// 비동기 함수 → 반드시 await isAdmin(session) 으로 사용
async function isAdmin(session) {
  if (!session || !session.user) return false;
  const { data, error } = await supabaseClient
    .from('admins')
    .select('user_id')
    .eq('user_id', session.user.id);
  if (error || !data) return false; // 조회 실패 시 관리자로 보지 않음
  return data.length === 1;
}

(function () {
  const ICON_LOGIN =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>';
  const ICON_LOGOUT =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';
  // 다크 모드로 바꾸는 버튼(달) / 라이트 모드로 바꾸는 버튼(해)
  const ICON_MOON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  const ICON_SUN =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>' +
    '<line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>' +
    '<line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>' +
    '<line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';

  const style = document.createElement('style');
  style.textContent = `
    body { padding-top: 76px !important; }
    .site-header {
      position: fixed; top: 0; left: 0; right: 0; z-index: 100;
      height: 60px; padding: 0 20px;
      display: flex; align-items: center; justify-content: space-between;
      background: var(--box); border-bottom: 1px solid var(--line);
      font-family: system-ui, -apple-system, "Malgun Gothic", sans-serif;
    }
    .site-header .logo {
      display: flex; align-items: center; gap: 8px;
      font-size: 18px; font-weight: bold; color: var(--text); text-decoration: none;
    }
    .site-header .logo-mark {
      width: 30px; height: 30px; border-radius: 8px;
      background: var(--accent); color: #fff;
      display: flex; align-items: center; justify-content: center; font-size: 15px;
    }
    .site-header nav { display: flex; align-items: center; gap: 8px; }
    .site-header nav a, .site-header .auth-btn {
      display: flex; align-items: center; gap: 6px;
      width: auto; padding: 8px 12px; border: none; border-radius: 8px;
      background: transparent; color: var(--text-2);
      font-size: 15px; font-family: inherit; text-decoration: none; cursor: pointer;
    }
    .site-header nav a:hover, .site-header .auth-btn:hover { background: var(--bg); color: var(--accent-text); }
    .site-header .auth-btn svg { width: 18px; height: 18px; }
    .site-header #themeBtn { padding: 8px; } /* 아이콘만 있는 버튼은 정사각형에 가깝게 */
    .site-header nav a[hidden] { display: none; }

    /* "목요일" 메뉴: 마우스를 올리면(또는 Tab으로 들어가면) 아래로 하위 메뉴가 펼쳐짐 */
    .site-header .dropdown { position: relative; }
    .site-header .dropdown-toggle {
      display: flex; align-items: center; gap: 4px;
      padding: 8px 12px; border: none; border-radius: 8px;
      background: transparent; color: var(--text-2);
      font-size: 15px; font-family: inherit; cursor: pointer;
    }
    .site-header .dropdown-toggle::after { content: "▾"; font-size: 12px; }
    .site-header .dropdown:hover .dropdown-toggle,
    .site-header .dropdown:focus-within .dropdown-toggle { background: var(--bg); color: var(--accent-text); }
    .site-header .dropdown-menu {
      display: none;
      position: absolute; top: 100%; left: 0;
      min-width: 140px; padding: 6px;
      background: var(--box); border: 1px solid var(--line); border-radius: 10px;
      box-shadow: 0 8px 20px rgba(0,0,0,0.08);
    }
    /* 버튼과 메뉴 사이 틈에서 마우스가 빠져도 메뉴가 닫히지 않게 투명한 다리를 둠 */
    .site-header .dropdown-menu::before {
      content: ""; position: absolute; left: 0; right: 0; top: -8px; height: 8px;
    }
    .site-header .dropdown:hover .dropdown-menu,
    .site-header .dropdown:focus-within .dropdown-menu { display: block; }
    .site-header .dropdown-menu a { white-space: nowrap; }
    .site-header .dropdown[hidden] { display: none; }
    /* 오른쪽 끝 메뉴는 화면 밖으로 넘치지 않게 오른쪽 기준으로 펼침 */
    .site-header .dropdown-menu.align-right { left: auto; right: 0; }
  `;
  document.head.appendChild(style);

  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `
    <a class="logo" href="index.html"><span class="logo-mark">D</span>DB Test</a>
    <nav>
      <!-- 게시판 메뉴 모음: 새로 추가하면 dropdown-menu 안에 <a>를 넣으면 됨
           (할 일·가계부는 로그인했을 때만 보임) -->
      <div class="dropdown">
        <button type="button" class="dropdown-toggle" aria-haspopup="true">게시판</button>
        <div class="dropdown-menu">
          <a href="notice.html">공지사항</a>
          <a href="board.html">자유게시판</a>
          <a href="qna.html">Q&amp;A</a>
          <a href="review.html">리뷰</a>
          <a href="inquiry.html">문의하기</a>
          <a href="todo.html" id="todoLink" hidden>할 일</a>
          <a href="budget.html" id="budgetLink" hidden>가계부</a>
        </div>
      </div>
      <!-- 목요일(12/3)에 추가한 메뉴들 -->
      <div class="dropdown">
        <button type="button" class="dropdown-toggle" aria-haspopup="true">목요일</button>
        <div class="dropdown-menu">
          <a href="booking.html">상담 신청</a>
          <a href="materials.html">자료실</a>
          <a href="vote.html">투표</a>
        </div>
      </div>
      <!-- 화요일(12/8)에 추가한 메뉴들 -->
      <div class="dropdown">
        <button type="button" class="dropdown-toggle" aria-haspopup="true">화요일</button>
        <div class="dropdown-menu">
          <a href="chat.html">채팅</a>
          <a href="img_reading.html">이미지 읽기</a>
          <a href="schedule.html" id="scheduleLink" hidden>내 스케줄</a>
          <a href="attendance.html" class="admin-only" hidden>출석</a>
        </div>
      </div>
      <!-- 9일차(12/10)에 추가한 메뉴들 -->
      <div class="dropdown">
        <button type="button" class="dropdown-toggle" aria-haspopup="true">9일차</button>
        <div class="dropdown-menu">
          <a href="gallery.html">갤러리</a>
          <a href="shuttle.html">셔틀버스</a>
        </div>
      </div>
      <!-- 질문 3개로 작업 스타일 추천 -->
      <a href="recommend.html">추천</a>
      <!-- 홈 맨 아래 Contact 영역으로 이동 -->
      <a href="index.html#contact">Contact</a>
      <a href="mypage.html" id="mypageLink" hidden>마이페이지</a>
      <!-- 관리자 전용 페이지 모음: 관리자에게만 보임. 새 관리자 페이지는 이 안에 <a>를 넣으면 됨 -->
      <div class="dropdown admin-only" hidden>
        <button type="button" class="dropdown-toggle" aria-haspopup="true">관리자</button>
        <div class="dropdown-menu align-right">
          <a href="admin-inquiries.html">문의 관리</a>
          <a href="admin-bookings.html">상담 관리</a>
          <a href="admin-materials.html">자료 관리</a>
          <a href="admin-members.html">회원 명단</a>
        </div>
      </div>
      <!-- 다크/라이트 모드 전환 (누르면 반대 모드로 바뀜) -->
      <button type="button" class="auth-btn" id="themeBtn"></button>
      <button type="button" class="auth-btn" id="authBtn"></button>
    </nav>
  `;
  document.body.prepend(header);

  const authBtn = header.querySelector('#authBtn');
  const themeBtn = header.querySelector('#themeBtn');

  // ───── 다크 모드 / 라이트 모드 ─────
  // 처음 모드는 <head>의 theme.js가 페이지가 그려지기 전에 이미 적용해 둠 (화면 번쩍임 방지)
  // 버튼 글자는 "누르면 바뀔 모드": 지금 라이트면 "다크 모드", 다크면 "라이트 모드"
  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function renderThemeBtn() {
    // 글자 대신 아이콘: 지금 라이트면 달(누르면 다크), 다크면 해(누르면 라이트)
    // 아이콘만 보이므로 화면 읽기 프로그램과 마우스 올림 안내용 이름을 따로 붙임
    const dark = currentTheme() === 'dark';
    const label = dark ? '라이트 모드' : '다크 모드';
    themeBtn.innerHTML = dark ? ICON_SUN : ICON_MOON;
    themeBtn.setAttribute('aria-label', label);
    themeBtn.title = label;
  }
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    renderThemeBtn();
  }
  themeBtn.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('theme', next); } catch (e) { /* 저장 못 해도 화면은 바뀜 */ }
  });
  // 다른 탭에서 모드를 바꾸면 이 탭도 같이 바뀜
  window.addEventListener('storage', (e) => {
    if (e.key === 'theme') applyTheme(e.newValue === 'dark' ? 'dark' : 'light');
  });
  renderThemeBtn();
  const mypageLink = header.querySelector('#mypageLink');
  const todoLink = header.querySelector('#todoLink');
  const budgetLink = header.querySelector('#budgetLink');
  const scheduleLink = header.querySelector('#scheduleLink');
  const adminLinks = header.querySelectorAll('.admin-only'); // 관리자 전용 메뉴 ("관리자" 드롭다운)
  let loggedIn = false;
  let adminCheckNo = 0; // 늦게 도착한 이전 관리자 확인 결과를 버리기 위한 번호
  let checkedUserId;    // 마지막으로 관리자 확인을 한 사람 (같은 사람이면 다시 확인하지 않음)

  // 관리자 전용 메뉴(문의 관리, 회원 명단): 관리자(admins 테이블)에게만 보임
  // (화면 표시용일 뿐, 실제로 문의를 읽을 수 있는지는 데이터베이스 규칙이 정함)
  async function renderAdminMenu(session) {
    const userId = session ? session.user.id : null;
    if (userId === checkedUserId) return; // 토큰 갱신 등으로 다시 불려도 사람이 같으면 그대로
    checkedUserId = userId;

    const myCheck = ++adminCheckNo;
    adminLinks.forEach((a) => { a.hidden = true; }); // 확인이 끝날 때까지는 숨김
    if (!session) return;
    const admin = await isAdmin(session);
    if (myCheck !== adminCheckNo) return;
    adminLinks.forEach((a) => { a.hidden = !admin; });
  }

  function render(session) {
    loggedIn = !!session;
    mypageLink.hidden = !loggedIn; // 마이페이지는 로그인했을 때만 보임
    todoLink.hidden = !loggedIn;   // 할 일도 로그인했을 때만 보임
    budgetLink.hidden = !loggedIn; // 가계부도 로그인했을 때만 보임
    scheduleLink.hidden = !loggedIn; // 내 스케줄도 로그인했을 때만 보임
    renderAdminMenu(session);
    authBtn.innerHTML = loggedIn ? ICON_LOGOUT + '<span>로그아웃</span>'
                                 : ICON_LOGIN + '<span>로그인</span>';
  }

  authBtn.addEventListener('click', async () => {
    if (!loggedIn) {
      location.href = 'login.html';
      return;
    }
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
      alert(error.message);
      return;
    }
    location.replace('login.html');
  });

  render(null);
  supabaseClient.auth.getSession().then(({ data }) => render(data.session));
  supabaseClient.auth.onAuthStateChange((_event, session) => render(session));
})();

// ───── 새 댓글 알림 (모든 페이지 공통) ─────
// 자유게시판(board_comments)에 새 댓글이 달리면 화면 오른쪽 아래에 4초 동안 알림을 띄움
// - 내가 쓴 댓글이면 알림을 띄우지 않음
// - 지금 그 글의 상세 화면(board-detail.html?id=글번호)을 보고 있으면 알림 대신 댓글 목록을 다시 불러옴
(function () {
  const style = document.createElement('style');
  style.textContent = `
    .comment-toasts {
      position: fixed; right: 20px; bottom: 20px; z-index: 200;
      display: flex; flex-direction: column; align-items: flex-end; gap: 8px;
      font-family: system-ui, -apple-system, "Malgun Gothic", sans-serif;
    }
    .comment-toast {
      max-width: 320px; padding: 12px 16px; border: none; border-radius: 10px;
      background: var(--accent); color: #fff; text-align: left;
      font-size: 14px; font-family: inherit; line-height: 1.4;
      box-shadow: 0 8px 24px rgba(0,0,0,0.18); cursor: pointer;
      word-break: break-word;
      animation: comment-toast-in 0.2s ease-out;
    }
    .comment-toast:hover { background: var(--accent-hover); }
    .comment-toast strong { margin-right: 4px; }
    @keyframes comment-toast-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
  `;
  document.head.appendChild(style);

  const box = document.createElement('div');
  box.className = 'comment-toasts';
  box.setAttribute('aria-live', 'polite');
  document.body.appendChild(box);

  // 댓글 내용 앞 20글자 (넘으면 … 붙임)
  function preview(text) {
    const chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim());
    return chars.length > 20 ? chars.slice(0, 20).join('') + '…' : chars.join('');
  }

  function showToast(comment) {
    const toast = document.createElement('button');
    toast.type = 'button';
    toast.className = 'comment-toast';
    const label = document.createElement('strong');
    label.textContent = '새 댓글:';
    toast.append(label, document.createTextNode(preview(comment.content))); // 글자로만 넣음
    toast.addEventListener('click', () => {
      location.href = 'board-detail.html?id=' + encodeURIComponent(comment.board_id);
    });
    box.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  }

  // 지금 열린 페이지가 이 댓글이 달린 글의 상세 화면인지
  function isViewingPost(boardId) {
    // 서버에 따라 주소 끝의 .html이 빠지기도 해서 둘 다 확인
    const page = location.pathname.split('/').pop().replace(/\.html$/, '');
    if (page !== 'board-detail') return false;
    return new URLSearchParams(location.search).get('id') === String(boardId);
  }

  supabaseClient
    .channel('new-comments')
    .on('postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'board_comments' },
      async (payload) => {
        const comment = payload.new;
        if (!comment || comment.board_id == null) return;

        // 그 글을 보고 있으면 알림 대신 댓글 목록 다시 불러오기 (board-detail.html의 loadComments)
        if (isViewingPost(comment.board_id)) {
          if (typeof window.loadComments === 'function') window.loadComments();
          return;
        }

        // 내가 쓴 댓글이면 알림 없음
        const session = await getCurrentSession();
        if (session && session.user.id === comment.user_id) return;

        showToast(comment);
      })
    .subscribe();
})();
