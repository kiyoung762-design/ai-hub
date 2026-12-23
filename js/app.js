/* AI모아ON — 앱 로직 (v2 · 화사한 3파전 토론 무대 / 완전 정적, 서버·외부 유료 API 0)
   - 45개 AI 서비스 필터(카테고리·무료만·검색·목적별 칩·즐겨찾기)
   - 3파전 토론 무대: 질문 → 적합도 TOP 3 등장(팝인) → ●●● 타이핑 → 좌·우·좌 말풍선 톡! 톡! 톡!
     → 바로 열기 / 답변 넣기(실제 답변으로 교체) → ② 서로 반박 → ③ 최종 결론
   - 가짜 AI 답변은 만들지 않는다. 말풍선 대사는 "토론 오프닝" 안내 멘트이며,
     진짜 답변은 사용자가 각 AI에서 받아 붙여 넣는다. (localStorage에만 저장) */
(function () {
  'use strict';

  var D = window.AI_HUB, I = window.AI_HUB_I18N;
  var LS = { favs: 'aihub_favs_v1', lang: 'aihub_lang_v1', free: 'aihub_freeonly_v1', council: 'aihub_council_v1' };
  var svcMap = {}, promptMap = {};
  D.services.forEach(function (s) { svcMap[s.id] = s; });
  D.prompts.forEach(function (p) { promptMap[p.id] = p; });

  var S = {
    lang: 'ko', tab: 'services', favs: [], freeOnly: false, favOnly: false,
    cat: 'all', purpose: null, query: '', promptCat: 'all',
    council: null, viewStep: 1
  };
  /* 말풍선별 패널 열림 상태(세션 한정, 저장하지 않음) */
  var OPEN = { prompt: {}, ans: {} };

  var CHAIRS = ['chatgpt', 'claude', 'gemini', 'grok', 'perplexity', 'deepseek'];
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ── 질문 의도 분류 (13종) → 의도별 드림팀 + 고유 역할 ───────── */
  var INTENTS = {
    business: {
      key: 'intentBusiness',
      kws: ['사업', '창업', '아이디어', '수익화', '매출', '수익', '사업계획', '스타트업', '투자', '시장성', '고객', '가격', '구독', '비즈니스', '수익모델', '수익 모델', 'bm', 'business', 'startup', 'idea', 'monetiz', 'revenue', 'pricing', 'invest', 'market', '事業', '収益', '起業', 'ビジネス', 'アイデア'],
      team: ['strategy', 'math', 'evidence', 'logic']
    },
    legal: {
      key: 'intentLegal',
      kws: ['계약서', '계약', '약관', '법률', '법적', '조항', '소송', '위약금', '손해배상', '특허', '상표', '저작권', '산재', '보험', '노동', '해고', '권리', '의무', 'contract', 'terms', 'legal', 'clause', 'patent', 'trademark', 'lawsuit', 'insurance', '契約', '法律', '特許', '商標', '条項'],
      team: ['logic', 'evidence', 'strategy', 'research']
    },
    code: {
      key: 'intentCode',
      kws: ['코드', '코딩', '개발', '프로그래밍', '에러', '버그', '오류', '함수', '변수', 'javascript', 'typescript', 'python', 'java', 'react', 'html', 'css', 'api', 'sql', '데이터베이스', '데이터베이스', '서버', '배포', '깃허브', 'github', '알고리즘', '앱 개발', '웹개발', 'script', 'debug', 'code', 'bug', 'error', 'deploy', 'function', 'コード', 'エラー', '開発', 'プログラミング'],
      team: ['code', 'logic', 'strategy', 'evidence']
    },
    writing: {
      key: 'intentWriting',
      kws: ['글쓰기', '글 ', '문장', '카피', '대본', '스크립트', '블로그', '기획', '기획서', '제안서', '보고서', 'ppt', '발표', '슬라이드', '이력서', '자기소개서', '메일', '작성', '교정', '첨삭', '요약', 'essay', 'writing', 'script', 'blog', 'copywriting', 'proposal', 'resume', 'report', '文章', '文章作成', '企画', 'ブログ', 'メール'],
      team: ['logic', 'strategy', 'evidence', 'multimodal']
    },
    marketing: {
      key: 'intentMarketing',
      kws: ['마케팅', '홍보', '광고', '숏츠', '쇼츠', '유튜브', '영상', '동영상', '콘텐츠', '캠페인', '썸네일', '브랜딩', '대본', '카피', 'sns', '인스타', '틱톡', '조회수', '클릭', '구독자', 'promotion', 'marketing', 'shorts', 'youtube', 'video', 'campaign', 'brand', 'content', 'マーケティング', '動画', '広告', 'プロモーション', 'コンテンツ'],
      team: ['strategy', 'realtime', 'visual', 'logic']
    },
    research: {
      key: 'intentResearch',
      kws: ['최신', '트렌드', '뉴스', '실시간', '팩트체크', '팩트', '논란', '검색', '조사', '리서치', '자료', '논문', '통계', '비교', '시세', '주가', '환율', '날씨', '연구', '사실', '지금', '요즘', 'latest', 'trend', 'news', 'fact', 'research', 'search', 'paper', 'study', 'compare', '最新', 'ニュース', 'トレンド', '調査', '論文', 'ファクト'],
      team: ['evidence', 'realtime', 'research', 'logic']
    },
    design: {
      key: 'intentDesign',
      kws: ['이미지', '그림', '포스터', '썸네일', '로고', '디자인', '사진', '일러스트', '배너', '카드뉴스', '표지', '아이콘', '색감', '폰트', 'ui', 'ux', 'image', 'poster', 'thumbnail', 'logo', 'design', 'illustration', 'banner', 'icon', '画像', 'デザイン', 'イラスト', 'ロゴ'],
      team: ['visual', 'strategy', 'logic', 'multimodal']
    },
    translate: {
      key: 'intentTranslate',
      kws: ['번역', '영작', '외국어', '영어로', '일본어로', '중국어로', '통역', 'translate', 'translation', 'english', 'japanese', '翻訳', '英語', '日本語'],
      team: ['translate', 'logic', 'evidence', 'multimodal']
    },
    audio: {
      key: 'intentAudio',
      kws: ['노래', '음악', '가사', '멜로디', 'bgm', '더빙', '음성', '목소리', 'song', 'music', 'lyric', 'voice', '音楽', '歌', 'ボイス'],
      team: ['audio', 'logic', 'strategy', 'multimodal']
    },
    math: {
      key: 'intentMath',
      kws: ['계산', '수학', '통계', '확률', '퍼센트', '이자', '대출', '세금', '손익', '예산', 'math', 'calculate', 'percent', 'tax', 'loan', '計算', '数学', '確率'],
      team: ['math', 'strategy', 'evidence', 'logic']
    },
    korean_write: {
      key: 'intentKoreanWrite',
      kws: ['한국어', '한국어로', '한국어 글', '한국어 문장', '한글', '한국말', '맞춤법', '카톡', '카카오톡', '사과문', '안내문', '인사말', '축사', '연설문', '위로문', '격식', '자기소개서', '이력서', '메신저', '다듬', '첨삭', 'hwp', 'korean', '韓国語'],
      team: ['korean', 'logic', 'korean_chat', 'strategy', 'korean_life', 'korean_local', 'evidence']
    },
    korean_admin: {
      key: 'intentKoreanAdmin',
      kws: ['행정', '민원', '주민센터', '주민등록', '등본', '초본', '전입', '구청', '시청', '정부24', '정부', '건강보험', '국민연금', '지원금', '신청서', '신청', '절차', '공문', '생활', '동네', '아파트', '이사', '전세', '월세', '병원', '약국', '버스', '지하철', 'KTX', '기차', '예매', '세무', '세금', '연말정산', '환급', '국민비서', '전자증명서', '증명서', '공공', '혜택', '육아', '학교', '학원', '부동산', '청약', '주택', '금융', '복지', '일자리', '취업', '나라장터', '입찰', '소상공인', '보험', '연금', '교육', '매물', '원룸', '투룸', '시세', '임대', '전월세', '국내', '行政', '生活', '韓国'],
      team: ['korean_life', 'korean_local', 'korean', 'korean_chat', 'evidence', 'realtime', 'strategy']
    },
    general: {
      key: 'intentGeneral',
      kws: [],
      team: ['strategy', 'logic', 'evidence', 'multimodal']
    }
  };

  /* 의도 팀에 없는데 질문에 맞으면 보강할 전문 역할 */
  var EXTRA_ROLES = [
    { role: 'translate', kws: ['번역', '영작', '외국어', '영어로', '일본어로', 'translate', 'translation', '翻訳', '英語'] },
    { role: 'doc', kws: ['ppt', '발표', '슬라이드', '기획서', '제안서', '보고서', 'presentation', 'slide', 'deck', 'プレゼン'] },
    { role: 'audio', kws: ['노래', '음악', '가사', '멜로디', 'bgm', '더빙', 'song', 'music', 'lyric', '音楽', '歌'] },
    { role: 'math', kws: ['계산', '수학', '통계', '확률', '예산', '손익', '비용', '마진', '퍼센트', 'math', 'calculate', 'budget', 'profit', 'margin', '計算', '予算', '利益'] },
    { role: 'realtime', kws: ['최신', '트렌드', '뉴스', '실시간', '팩트', '논란', '시세', '주가', '환율', '날씨', 'latest', 'trend', 'news', 'realtime', 'fact', '最新', 'ニュース', 'トレンド'] },
    { role: 'code', kws: ['코드', '코딩', '개발', '프로그래밍', '에러', '버그', '오류', 'html', 'css', 'javascript', 'python', 'react', 'github', 'api', 'sql', '배포', '함수', 'code', 'bug', 'error', 'deploy', 'コード', 'エラー', '開発'] },
    { role: 'visual', kws: ['이미지', '그림', '포스터', '썸네일', '로고', '일러스트', '배너', '카드뉴스', '표지', '아이콘', 'image', 'poster', 'thumbnail', 'logo', 'illustration', 'banner', '画像', 'イラスト'] },
    { role: 'research', kws: ['논문', '요약', '조사', '리서치', '자료 정리', 'paper', 'research', 'summary', 'summarize', '論文', '要約', '調査'] },
    { role: 'multimodal', kws: ['유튜브', 'pdf', '파일', '동영상', 'video', 'youtube', 'google', '動画', 'ファイル'] }
  ];

  /* ── 유틸 ────────────────────────────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function t(key, vars) {
    var dict = I[S.lang] || I.ko;
    var s = (dict[key] != null) ? dict[key] : (I.ko[key] != null ? I.ko[key] : key);
    if (vars) { for (var k in vars) s = s.split('{' + k + '}').join(String(vars[k])); }
    return s;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function clip(txt, max) {
    var s = String(txt || '').trim();
    var n = max || 1200;
    return s.length > n ? s.slice(0, n) + ' …' : s;
  }
  function roleName(role) { return t(D.roles[role].key); }
  function capKey(role) { return String(role).split('_').map(function (p) { return p.charAt(0).toUpperCase() + p.slice(1); }).join(''); }
  function pcLabel(id) { for (var i = 0; i < D.promptCats.length; i++) if (D.promptCats[i].id === id) return D.promptCats[i].emoji + ' ' + t(D.promptCats[i].key); return id; }
  function catLabel(id) { if (id === 'all') return '🗂️ ' + t('catAll'); for (var i = 0; i < D.categories.length; i++) if (D.categories[i].id === id) return D.categories[i].emoji + ' ' + t(D.categories[i].key); return id; }
  function purposeById(id) { for (var i = 0; i < D.purposes.length; i++) if (D.purposes[i].id === id) return D.purposes[i]; return null; }
  function rgbStr(hex) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    if (isNaN(n) || h.length !== 6) return '91,124,255';
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }
  function rcVars(hex) {
    var r = rgbStr(hex);
    return '--rc:#' + String(hex || '#5b7cff').replace('#', '') + ';--rc-08:rgba(' + r + ',0.07);--rc-12:rgba(' + r + ',0.12);--rc-15:rgba(' + r + ',0.16);--rc-22:rgba(' + r + ',0.26);--rc-25:rgba(' + r + ',0.28);--rc-30:rgba(' + r + ',0.32)';
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2300);
  }

  /* ── 저장소 ──────────────────────────────────────────── */
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  function saveFavs() { lsSet(LS.favs, S.favs); }
  function saveCouncil() {
    if (!S.council) { try { localStorage.removeItem(LS.council); } catch (e) { /* ignore */ } return; }
    lsSet(LS.council, {
      q: S.council.q, intent: S.council.intent, team: S.council.team, r1: S.council.r1, r2: S.council.r2,
      r2gen: S.council.r2gen, r3gen: S.council.r3gen,
      chair: S.council.chair, finalNote: S.council.finalNote, viewStep: S.viewStep
    });
  }

  /* ── 질문 의도 분류 + 적합도 TOP 3 정예 출전 ────────────── */
  var INTENT_AFFINITY = {
    business:  { strategy: 3, math: 3, evidence: 2, logic: 2, doc: 1, multimodal: 1 },
    legal:     { logic: 3, evidence: 3, strategy: 2, research: 2, math: 1, translate: 1 },
    code:      { code: 4, logic: 3, strategy: 2, evidence: 2, math: 1, multimodal: 1 },
    writing:   { logic: 3, strategy: 2, evidence: 2, multimodal: 1, doc: 1, research: 1 },
    marketing: { strategy: 3, visual: 3, logic: 2, realtime: 2, audio: 1, doc: 1 },
    research:  { evidence: 4, realtime: 3, research: 3, logic: 2, multimodal: 1 },
    design:    { visual: 4, strategy: 2, logic: 2, multimodal: 2, doc: 1 },
    translate: { translate: 4, logic: 2, evidence: 2, multimodal: 1, strategy: 1 },
    audio:     { audio: 4, logic: 2, strategy: 1, multimodal: 1 },
    math:      { math: 4, strategy: 2, evidence: 2, logic: 1 },
    korean_write: { korean: 5, logic: 3, strategy: 2, korean_chat: 2.4, korean_life: 1.5, korean_local: 1.5, evidence: 1.5 },
    korean_admin: { korean_life: 4.5, korean_local: 4.5, korean: 3.5, korean_chat: 3, evidence: 2, strategy: 1.5, realtime: 1 },
    general:   { strategy: 3, logic: 3, evidence: 3, multimodal: 3, research: 1, math: 1 }
  };

  /* 역할별로 "이런 질문이면 자신 있다"는 키워드 */
  var ROLE_KWS = {
    strategy:   ['사업', '창업', '전략', '계획', '아이디어', '선택', '우선순위', '로드맵', '목표', '결정', 'business', 'strategy', 'plan', 'roadmap', '事業', '戦略', '計画'],
    logic:      ['논리', '문장', '글쓰기', '글 ', '카피', '대본', '스크립트', '계약', '조항', '교정', '첨삭', '요약', '리뷰', 'writing', 'logic', 'script', '文章', '論理', '契約'],
    evidence:   ['출처', '근거', '검색', '조사', '리서치', '논문', '통계', '팩트', '사실', '최신', '확인', '트렌드', 'fact', 'source', 'research', 'evidence', '出典', '根拠', '検索'],
    multimodal: ['유튜브', '영상', '이미지', '사진', 'pdf', '파일', '구글', '자료', '비교', 'video', 'youtube', 'image', 'pdf', 'google', '動画', '画像'],
    realtime:   ['최신', '트렌드', '뉴스', '실시간', '지금', '요즘', '논란', '시세', '주가', '환율', '날씨', 'latest', 'trend', 'news', 'realtime', '最新', 'ニュース', 'トレンド'],
    code:       ['코드', '코딩', '개발', '프로그래밍', '에러', '버그', '오류', '함수', 'javascript', 'typescript', 'python', 'react', 'api', 'sql', '배포', '깃허브', 'github', 'code', 'bug', 'error', 'debug', 'コード', 'エラー', '開発'],
    visual:     ['이미지', '그림', '포스터', '썸네일', '로고', '디자인', '일러스트', '배너', '사진', '아이콘', '영상', '동영상', 'image', 'poster', 'thumbnail', 'logo', 'design', 'illustration', '画像', 'デザイン'],
    doc:        ['ppt', '발표', '슬라이드', '보고서', '기획서', '제안서', '문서', 'presentation', 'slide', 'report', 'deck', 'プレゼン'],
    audio:      ['노래', '음악', '가사', '멜로디', 'bgm', '더빙', '음성', '송', 'song', 'music', 'lyric', 'voice', '音楽', '歌'],
    research:   ['논문', '요약', '자료', '조사', '리서치', '공부', '정리', '학습', 'paper', 'research', 'summary', 'summarize', '研究', '論文', '要約'],
    translate:  ['번역', '영작', '영어', '일본어', '중국어', '외국어', 'translate', 'translation', 'english', 'japanese', '翻訳', '英語'],
    math:       ['계산', '수학', '통계', '확률', '예산', '수익', '손익', '비용', '마진', '퍼센트', '가격', 'math', 'calculate', 'budget', 'profit', 'cost', 'margin', '計算', '予算', '利益'],
    korean:     ['한국어', '한글', '한국말', '맞춤법', '카톡', '카카오톡', '사과문', '안내문', '인사말', '축사', '연설문', '자기소개서', '이력서', '공문', 'hwp', 'korean', '韓国語'],
    korean_life:['행정', '민원', '주민센터', '주민등록', '등본', '초본', '전입', '구청', '시청', '정부24', '정부', '건강보험', '국민연금', '지원금', '신청서', '신청', '절차', '공문', '생활', '동네', '아파트', '이사', '전세', '월세', '병원', '약국', '버스', '지하철', 'KTX', '기차', '예매', '세무', '연말정산', '환급', '건강', '국민비서', '전자증명서', '증명서', '공공', '혜택', '육아', '학교', '학원', '국내', '行政', '生活', '韓国'],
    korean_chat:['국내', '국산', '한국어', '한국말', 'korean', 'korea', '韓国'],
    korean_local:['부동산', '청약', '주택', '집값', '아파트', '금융', '복지', '일자리', '취업', '나라장터', '입찰', '소상공인', '보험', '연금', '교육', '세금', '세무', '연말정산', '환급', '혜택', '생활', '국민비서', '전자증명서', '증명서', '공공', '행정', '민원', '주민등록', '등본', 'KTX', '예매', '매물', '원룸', '투룸', '시세', '임대', '전월세', '내집마련']
  };

  function classify(q) {
    var text = ' ' + String(q || '').toLowerCase() + ' ';
    var best = 'general', bestScore = 0;
    Object.keys(INTENTS).forEach(function (id) {
      if (id === 'general') return;
      var sc = 0;
      INTENTS[id].kws.forEach(function (k) { if (k && text.indexOf(k) >= 0) sc += (k.length >= 4 ? 1.5 : 1); });
      if (sc > bestScore) { bestScore = sc; best = id; }
    });
    if (bestScore < 1) best = 'general';

    var aff = INTENT_AFFINITY[best] || INTENT_AFFINITY.general;
    var order = INTENTS[best].team.concat(INTENTS.general.team, Object.keys(D.roles));
    var scored = Object.keys(ROLE_KWS).map(function (role) {
      var hits = 0, matched = [];
      ROLE_KWS[role].forEach(function (k) {
        if (k && text.indexOf(k) >= 0) { hits++; if (matched.length < 3 && matched.indexOf(k) < 0) matched.push(k.trim()); }
      });
      var score = (aff[role] || 0) + Math.min(hits, 4) * 1.2;
      return { role: role, score: score, hits: hits, matched: matched };
    });
    scored.sort(function (a, b) { return (b.score - a.score) || (order.indexOf(a.role) - order.indexOf(b.role)); });
    var maxScore = scored[0].score || 1;
    scored.forEach(function (s) { s.pct = Math.max(61, Math.min(99, Math.round(62 + 37 * (s.score / maxScore)))); });

    var info = {};
    scored.forEach(function (s) { info[s.role] = { score: s.score, pct: s.pct, matched: s.matched }; });
    return {
      intent: best,
      team: scored.slice(0, 3).map(function (s) { return s.role; }),
      pool: scored.slice(3).map(function (s) { return s.role; }),
      ranked: scored.map(function (s) { return s.role; }),
      info: info
    };
  }

  /* ── 프롬프트 생성 (가짜 답변 없음 — 질문 프롬프트만) ─────── */
  function rolePromptKey(role) { return 'p' + role.charAt(0).toUpperCase() + role.slice(1); }
  function buildRolePrompt(role) { return t(rolePromptKey(role), { q: S.council ? S.council.q : '' }); }
  function r1Count() { if (!S.council) return 0; return S.council.team.filter(function (r) { return String(S.council.r1[r] || '').trim().length > 0; }).length; }
  function r2Count() { if (!S.council) return 0; return S.council.team.filter(function (r) { return String((S.council.r2 || {})[r] || '').trim().length > 0; }).length; }

  function buildCritiquePrompt(role) {
    var c = S.council; if (!c) return '';
    var info = D.roles[role], svc = svcMap[info.ai];
    var selfRaw = String(c.r1[role] || '').trim();
    var self = selfRaw ? clip(selfRaw) : t('r2SelfNone');
    var others = [];
    c.team.forEach(function (r) {
      if (r === role) return;
      var txt = String(c.r1[r] || '').trim();
      if (txt) others.push(t('r2BlockLine', { role: roleName(r), ai: svcMap[D.roles[r].ai].name, text: clip(txt) }));
    });
    var othersBlock = others.length ? others.join('\n\n') : t('r2OthersNone');
    return t('r2Prompt', { role: roleName(role), ai: svc.name, q: c.q, self: self, others: othersBlock });
  }

  function buildFinalPrompt() {
    var c = S.council; if (!c) return '';
    var r1b = [], r2b = [];
    c.team.forEach(function (r) {
      var svc = svcMap[D.roles[r].ai];
      var a1 = String(c.r1[r] || '').trim();
      if (a1) r1b.push(t('r2BlockLine', { role: roleName(r), ai: svc.name, text: clip(a1, 1600) }));
      var a2 = String((c.r2 || {})[r] || '').trim();
      if (a2) r2b.push(t('r2BlockLine2', { role: roleName(r), ai: svc.name, text: clip(a2, 1600) }));
    });
    return t('r3Prompt', {
      q: c.q,
      r1: r1b.length ? r1b.join('\n\n') : '-',
      r2: r2b.length ? r2b.join('\n\n') : t('r3NoR2Text')
    });
  }

  function buildAllR1() {
    var c = S.council; if (!c) return '';
    return c.team.map(function (r, i) {
      return '[' + (i + 1) + '] ' + D.roles[r].emoji + ' ' + roleName(r) + ' · ' + svcMap[D.roles[r].ai].name + '\n' + buildRolePrompt(r);
    }).join('\n\n');
  }
  function buildAllR2() {
    var c = S.council; if (!c) return '';
    return c.team.map(function (r, i) {
      return '[' + (i + 1) + '] ' + D.roles[r].emoji + ' ' + roleName(r) + ' · ' + svcMap[D.roles[r].ai].name + '\n' + buildCritiquePrompt(r);
    }).join('\n\n');
  }

  function getPrompt(kind, role) {
    if (kind === 'r1') return buildRolePrompt(role);
    if (kind === 'r2') return buildCritiquePrompt(role);
    if (kind === 'r3') return buildFinalPrompt();
    if (kind === 'all1') return buildAllR1();
    if (kind === 'all2') return buildAllR2();
    if (kind && kind.indexOf('pr:') === 0) { var p = promptMap[kind.slice(3)]; return p ? (p.p[S.lang] || p.p.ko) : ''; }
    return '';
  }

  /* 프리필 URL은 실제 동작이 확인된 곳만(chatgpt ?q=, claude /new?q=, perplexity ?q=, grok ?q=).
     나머지는 클립보드 복사 + 공식 사이트 열기. */
  function openSpec(svc, prompt) {
    if (svc.prefill) return { href: svc.prefill.split('{q}').join(encodeURIComponent(prompt)), prefill: true };
    return { href: svc.url, prefill: false };
  }

  /* ── 복사 ────────────────────────────────────────────── */
  function fallbackCopy(txt) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.focus(); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta); return ok;
    } catch (e) { return false; }
  }
  function copyText(txt) {
    return new Promise(function (resolve) {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(txt).then(function () { resolve(true); }, function () { resolve(fallbackCopy(txt)); });
      } else { resolve(fallbackCopy(txt)); }
    });
  }
  function doCopy(txt, btn) {
    if (!txt) return;
    copyText(txt).then(function (ok) {
      toast(ok ? t('copied') : t('copyFail'));
      if (ok && btn && btn.classList && btn.classList.contains('copy')) {
        if (!btn.dataset.orig) btn.dataset.orig = btn.textContent;
        btn.textContent = '✓ ' + t('copiedShort');
        btn.classList.add('copied');
        clearTimeout(btn._t);
        btn._t = setTimeout(function () { btn.textContent = btn.dataset.orig; btn.classList.remove('copied'); }, 1500);
      }
    });
  }

  /* ════════════════════════════════════════════════════════
     🎪 3파전 토론 무대
     ════════════════════════════════════════════════════════ */
  function provText(role) { return t('prov' + capKey(role)); }

  /* 말풍선 대본(오프닝 안내 멘트) — 실제 AI 답변이 아님을 배지로 표시한다 */
  function scriptText(round, role) {
    var c = S.council; if (!c) return '';
    if (round === 'r3') {
      var chairSvc = svcMap[c.chair] || svcMap.chatgpt;
      return t('cut3Script', { chair: chairSvc.name });
    }
    var info = D.roles[role]; if (!info) return '';
    if (round === 'r1') {
      var idx = c.team.indexOf(role);
      var nextRole = c.team[(idx + 1) % c.team.length] || role;
      var nextSvc = svcMap[D.roles[nextRole].ai];
      var target = (nextRole === role) ? nextSvc.name : (nextSvc.name + ' (' + roleName(nextRole) + ')');
      return t('openLine', { emoji: info.emoji, role: roleName(role), why: t(info.whyKey) }) + '\n' +
             t('fitLine', { fit: t(info.fitKey) }) + '\n' +
             t('provLine', { target: target, prov: provText(role) });
    }
    var others = c.team.filter(function (r) { return r !== role; }).map(function (r) { return svcMap[D.roles[r].ai].name; });
    return t('cut2Script') + '\n' + t('provLine', { target: others.join(' · '), prov: provText(role) });
  }

  function castHTML() {
    var c = S.council;
    return c.team.map(function (role, i) {
      var info = D.roles[role], svc = svcMap[info.ai];
      var fi = (c.info && c.info[role]) || { pct: 70 };
      return '<div class="debater" data-role="' + role + '" style="' + rcVars(svc.color) + ';--i:' + i + '">' +
        '<div class="dv-ava"><span class="dv-emoji" aria-hidden="true">' + svc.emoji + '</span><span class="dv-pct" data-pct="' + fi.pct + '">' + fi.pct + '%</span></div>' +
        '<div class="dv-name">' + esc(svc.name) + '</div>' +
        '<div class="dv-role">' + info.emoji + ' ' + esc(roleName(role)) + '</div>' +
        '</div>';
    }).join('');
  }

  function rowHTML(round, role, idx) {
    var c = S.council;
    var isR3 = round === 'r3';
    var info = isR3 ? null : D.roles[role];
    var svc = isR3 ? (svcMap[c.chair] || svcMap.chatgpt) : svcMap[info.ai];
    var key = isR3 ? 'r3:final' : (round + ':' + role);
    var raw = isR3 ? String(c.finalNote || '') : String((c[round] && c[round][role]) || '');
    var hasAns = raw.trim().length > 0;
    var promptText = isR3 ? buildFinalPrompt() : (round === 'r1' ? buildRolePrompt(role) : buildCritiquePrompt(role));
    var sp = openSpec(svc, promptText);
    var side = (idx % 2 === 0) ? 'left' : 'right';
    var fi = (!isR3 && c.info && c.info[role]) || { pct: 70 };

    var badgeCls = hasAns ? ('real' + (isR3 ? ' gold' : '')) : 'script';
    var badgeText = hasAns
      ? (isR3 ? t('badgeFinal') : t('badgeReal'))
      : (round === 'r1' ? t('badgeScript') : (round === 'r2' ? t('badgeScript2') : t('badgeScript3')));
    var text = hasAns ? raw : scriptText(round, role);

    var whoHTML = isR3
      ? '<span class="b-name">' + esc(svc.name) + '</span><span class="b-role">👑 ' + esc(t('r3Chair')) + '</span>'
      : '<span class="b-name">' + esc(svc.name) + '</span><span class="b-role">' + info.emoji + ' ' + esc(roleName(role)) + '</span><span class="b-pct">' + esc(t('fitLabel')) + ' ' + fi.pct + '%</span>';

    var openHTML = sp.prefill
      ? '<a class="pill open" href="' + esc(sp.href) + '" target="_blank" rel="noopener noreferrer">' + esc(t('openNow')) + '</a>'
      : '<a class="pill open copyvariant" href="' + esc(svc.url) + '" target="_blank" rel="noopener noreferrer" data-copyopen="' + round + '"' + (isR3 ? '' : ' data-role="' + role + '"') + '>' + esc(t('openNow')) + '</a>';

    var taId = isR3 ? 'finalNote' : (round + '-ans-' + role);
    var taRole = isR3 ? 'final' : role;
    var taPh = isR3 ? t('r3NotePh') : t(round === 'r1' ? 'r1AnswerPh' : 'r2AnswerPh', { ai: svc.name });
    var pmLabel = round === 'r2' ? t('r2PromptLabel') : (isR3 ? t('r3PromptLabel') : t('promptBoxLabel'));
    var copyBtn = '<button type="button" class="mini-btn copy" data-copy="' + round + '"' + (isR3 ? '' : ' data-role="' + role + '"') + '>' + esc(t('promptCopy')) + '</button>';

    return '<div class="b-row ' + side + (hasAns ? ' has-real' : '') + (OPEN.ans[key] ? ' ans-open' : '') + (OPEN.prompt[key] ? ' pm-open' : '') + '" data-round="' + round + '" data-role="' + taRole + '" style="' + rcVars(svc.color) + ';--i:' + idx + '">' +
      '<div class="b-ava" aria-hidden="true"><span>' + svc.emoji + '</span></div>' +
      '<div class="b-col">' +
        '<div class="b-who">' + whoHTML + '</div>' +
        '<div class="bubble">' +
          '<span class="b-badge ' + badgeCls + '" data-badge>' + esc(badgeText) + '</span>' +
          '<div class="typing" aria-hidden="true"><i></i><i></i><i></i></div>' +
          '<p class="b-text" data-text>' + esc(text) + '</p>' +
        '</div>' +
        '<div class="b-actions">' + openHTML +
          '<button type="button" class="pill ans" data-act="ans" data-key="' + key + '">' + esc(hasAns ? t('answerEdit') : t('answerBtn')) + '</button>' +
          '<button type="button" class="b-link" data-act="pm" data-key="' + key + '" aria-expanded="' + (OPEN.prompt[key] ? 'true' : 'false') + '">' + esc(OPEN.prompt[key] ? t('promptHide') : t('promptShow')) + '</button>' +
        '</div>' +
        '<div class="b-extra ans-box" data-extra="ans"' + (OPEN.ans[key] ? '' : ' hidden') + '>' +
          '<label class="ex-lbl" for="' + taId + '">✍️ ' + esc(t('answerLabel', { ai: svc.name })) + '</label>' +
          '<textarea id="' + taId + '" class="answer' + (hasAns ? ' has' : '') + '" data-answer="' + round + '" data-role="' + taRole + '" rows="3" placeholder="' + esc(taPh) + '">' + esc(raw) + '</textarea>' +
        '</div>' +
        '<div class="b-extra pm-box" data-extra="pm"' + (OPEN.prompt[key] ? '' : ' hidden') + '>' +
          '<div class="pm-head"><span>💬 ' + esc(pmLabel) + '</span>' + copyBtn + '</div>' +
          '<pre class="prompt" data-box>' + esc(promptText) + '</pre>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function chairsHTML() {
    var c = S.council;
    if (!c) return '';
    return CHAIRS.filter(function (id) { return !!svcMap[id]; }).map(function (id) {
      var s = svcMap[id];
      return '<button type="button" class="chair-chip' + (c.chair === id ? ' active' : '') + '" data-chair="' + id + '" aria-pressed="' + (c.chair === id ? 'true' : 'false') + '">' + s.emoji + ' ' + esc(s.name) + '</button>';
    }).join('');
  }

  function markShown(root) {
    $$('.b-row', root).forEach(function (r) { r.classList.remove('pre', 'typing', 'post'); r.classList.add('post'); });
  }

  function renderCut2() {
    var c = S.council, el = $('#bubbles2');
    if (!el) return;
    if (c && c.r2gen && c.team && c.team.length) {
      el.innerHTML = c.team.map(function (role, i) { return rowHTML('r2', role, i); }).join('');
      markShown(el);
    } else el.innerHTML = '';
  }

  function renderCut3() {
    var c = S.council, el = $('#bubbles3'), ch = $('#chairRow');
    if (!el) return;
    if (c && c.r3gen && c.team && c.team.length) {
      if (ch) ch.innerHTML = chairsHTML();
      el.innerHTML = rowHTML('r3', 'final', 0);
      markShown(el);
    } else {
      if (ch) ch.innerHTML = '';
      el.innerHTML = '';
    }
  }

  function renderStage() {
    var c = S.council;
    var has = !!(c && c.team && c.team.length);
    var qEl = $('#councilQ');
    if (qEl && c && c.q && document.activeElement !== qEl) qEl.value = c.q;
    $('#stageEmpty').hidden = has;
    $('#scriptNote').hidden = !has;
    var cast = $('#cast');
    cast.hidden = !has;
    cast.classList.remove('play');
    cast.innerHTML = has ? castHTML() : '';
    $('#bubbles1').innerHTML = has ? c.team.map(function (role, i) { return rowHTML('r1', role, i); }).join('') : '';
    if (has) markShown($('#bubbles1'));
    renderCut2();
    renderCut3();
    updateStatus();
  }

  function roundsHTML() {
    var c = S.council;
    var has = !!(c && c.team && c.team.length);
    var ready = has && r1Count() >= 1;
    var r2 = !!(c && c.r2gen), r3 = !!(c && c.r3gen);
    function cls(i, done, locked) {
      var a = [];
      if (S.viewStep === i) a.push('active'); else if (done) a.push('done');
      if (locked) a.push('locked');
      return a.join(' ');
    }
    return '<button type="button" class="rstep ' + cls(1, has, false) + '" data-step="1" role="tab"><b>1</b>' + esc(t('rstep1')) + '</button>' +
      '<span class="rarrow">→</span>' +
      '<button type="button" class="rstep ' + cls(2, r2, !ready) + '" data-step="2" role="tab"><b>2</b>' + esc(t('rstep2')) + '</button>' +
      '<span class="rarrow">→</span>' +
      '<button type="button" class="rstep ' + cls(3, r3, !ready) + '" data-step="3" role="tab"><b>3</b>' + esc(t('rstep3')) + '</button>';
  }

  function updateStatus() {
    var c = S.council;
    var has = !!(c && c.team && c.team.length);
    var n1 = r1Count();
    var it = $('#intentTag');
    if (it) {
      var txt = (c && c.intent) ? ('🎯 ' + t('intentLabel') + ': ' + t(INTENTS[c.intent] ? INTENTS[c.intent].key : 'intentGeneral')) : '';
      it.textContent = txt; it.hidden = !(txt && has);
    }
    $('#teamCount').textContent = has ? t('teamReady', { n: c.team.length }) : '';
    $('#replayBtn').hidden = !has;
    $('#nextRow').hidden = !has;
    $('#copyAllRow').hidden = !has;
    var nh = $('#nextHint');
    nh.textContent = has ? (n1 >= 1 ? t('nextReady', { n: n1 }) : t('nextHint')) : '';
    nh.classList.toggle('ready', n1 >= 1);
    $('#roundsStrip').innerHTML = roundsHTML();
    var aw = $('#addOne');
    if (aw) {
      var canAdd = has && c.team.length === 3 && c.pool && c.pool.length > 0;
      aw.hidden = !canAdd;
      if (canAdd) aw.textContent = t('addOne') + ' — ' + svcMap[D.roles[c.pool[0]].ai].name;
    }
    var b2 = $('#btnR2'); if (b2) b2.textContent = t('nextR2');
    var b3 = $('#btnR3'); if (b3) b3.textContent = t('nextR3');
    var b3b = $('#btnR3b'); if (b3b) b3b.textContent = t('nextR3');
    var cut2 = $('#cut2'); if (cut2) cut2.hidden = !(c && c.r2gen);
    var cut3 = $('#cut3'); if (cut3) cut3.hidden = !(c && c.r3gen);
  }

  /* ── 장면 연출 타이머 ─────────────────────────────────── */
  var seqTimers = [];
  function later(fn, ms) { seqTimers.push(setTimeout(fn, ms)); }
  function clearSeq() {
    seqTimers.forEach(clearTimeout); seqTimers = [];
    $$('.b-row.pre, .b-row.typing').forEach(function (r) { r.classList.remove('pre', 'typing'); r.classList.add('post'); });
  }

  function animatePct() {
    if (REDUCED) return;
    $$('#cast .dv-pct').forEach(function (el, i) {
      var target = parseInt(el.getAttribute('data-pct'), 10) || 0;
      var start = (window.performance ? performance.now() : Date.now()) + i * 150 + 140;
      var dur = 650;
      function step(now) {
        var p = Math.max(0, Math.min(1, (now - start) / dur));
        var e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * e) + '%';
        if (p < 1) requestAnimationFrame(step); else el.textContent = target + '%';
      }
      requestAnimationFrame(step);
    });
  }

  /* 1라운드: 3파전 등장(팝인) → ●●● 타이핑 → 말풍선 톡! 톡! 톡! (좌·우·좌) */
  function playRound1() {
    var rows = $$('#bubbles1 .b-row');
    var cast = $('#cast');
    if (!rows.length) return;
    clearSeq();
    cast.classList.remove('play'); void cast.offsetWidth;
    if (REDUCED) { rows.forEach(function (r) { r.classList.remove('pre', 'typing', 'post'); r.classList.add('post'); }); return; }
    cast.classList.add('play');
    animatePct();
    rows.forEach(function (r) { r.classList.remove('post', 'typing'); r.classList.add('pre'); });
    rows.forEach(function (row, i) {
      var t0 = 560 + i * 840;
      later(function () { row.classList.remove('pre'); row.classList.add('typing'); }, t0);
      later(function () { row.classList.remove('typing'); row.classList.add('post'); }, t0 + 660);
    });
    var end = 560 + rows.length * 840 + 240;
    later(function () { var rb = $('#replayBtn'); rb.classList.remove('pulse'); void rb.offsetWidth; rb.classList.add('pulse'); }, end);
  }

  /* 2·3라운드: 타이핑 → 말풍선 차례로 */
  function playCut(n) {
    var rows = $$('#bubbles' + n + ' .b-row');
    if (!rows.length) return;
    clearSeq();
    if (REDUCED) { rows.forEach(function (r) { r.classList.remove('pre', 'typing', 'post'); r.classList.add('post'); }); return; }
    rows.forEach(function (r) { r.classList.remove('post', 'typing'); r.classList.add('pre'); });
    rows.forEach(function (row, i) {
      var t0 = 140 + i * 780;
      later(function () { row.classList.remove('pre'); row.classList.add('typing'); }, t0);
      later(function () { row.classList.remove('typing'); row.classList.add('post'); }, t0 + 620);
    });
  }

  /* ── 말풍선 동기화(답변 붙여넣기 → 즉시 실제 답변으로 교체) ── */
  function syncRow(round, role) {
    var c = S.council; if (!c) return;
    var row = document.querySelector('.b-row[data-round="' + round + '"][data-role="' + role + '"]');
    if (!row) return;
    var isR3 = round === 'r3';
    var raw = isR3 ? String(c.finalNote || '') : String((c[round] && c[round][role]) || '');
    var val = raw.trim();
    var txt = row.querySelector('[data-text]');
    var badge = row.querySelector('[data-badge]');
    if (val) {
      if (txt) txt.textContent = raw;
      if (badge) { badge.textContent = isR3 ? t('badgeFinal') : t('badgeReal'); badge.className = 'b-badge real' + (isR3 ? ' gold' : ''); }
      row.classList.add('has-real');
    } else {
      if (txt) txt.textContent = scriptText(round, role);
      if (badge) {
        badge.textContent = round === 'r1' ? t('badgeScript') : (round === 'r2' ? t('badgeScript2') : t('badgeScript3'));
        badge.className = 'b-badge script';
      }
      row.classList.remove('has-real');
    }
    var ab = row.querySelector('[data-act="ans"]');
    if (ab) ab.textContent = val ? t('answerEdit') : t('answerBtn');
  }

  /* 1라운드 답변이 바뀌면 2·3라운드 프롬프트 상자/열기 링크 갱신 */
  function patchOpen(row, svc, promptText, kind, role) {
    if (!row) return;
    var a = row.querySelector('.pill.open'); if (!a) return;
    var sp = openSpec(svc, promptText);
    if (sp.prefill) { a.className = 'pill open'; a.setAttribute('href', sp.href); a.removeAttribute('data-copyopen'); a.removeAttribute('data-role'); }
    else {
      a.className = 'pill open copyvariant'; a.setAttribute('href', svc.url);
      a.setAttribute('data-copyopen', kind);
      if (role) a.setAttribute('data-role', role); else a.removeAttribute('data-role');
    }
  }
  function refreshDerived() {
    var c = S.council; if (!c) return;
    if (c.r2gen) {
      $$('#bubbles2 .b-row').forEach(function (row) {
        var role = row.getAttribute('data-role');
        if (!D.roles[role]) return;
        var svc = svcMap[D.roles[role].ai];
        var promptText = buildCritiquePrompt(role);
        var box = row.querySelector('[data-box]'); if (box) box.textContent = promptText;
        patchOpen(row, svc, promptText, 'r2', role);
      });
    }
    if (c.r3gen) {
      var prompt3 = buildFinalPrompt();
      var row3 = document.querySelector('#bubbles3 .b-row');
      var box3 = row3 ? row3.querySelector('[data-box]') : null; if (box3) box3.textContent = prompt3;
      patchOpen(row3, svcMap[c.chair] || svcMap.chatgpt, prompt3, 'r3', '');
    }
  }

  function scrollToEl(sel) {
    var el = (typeof sel === 'string') ? document.querySelector(sel) : sel;
    if (!el) return;
    try { el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' }); } catch (e) { el.scrollIntoView(); }
  }

  /* ── 질문 → 토론 시작! ─────────────────────────────────── */
  function onCall() {
    var qEl = $('#councilQ'); var q = qEl.value.trim();
    if (!q) { toast(t('noQuestion')); qEl.focus(); return; }
    if (S.council && S.council.q === q && S.council.team && S.council.team.length) {
      scrollToEl('#stageCard');
      playRound1();
      toast(t('teamReady', { n: S.council.team.length }));
      return;
    }
    var cls = classify(q);
    OPEN = { prompt: {}, ans: {} };
    S.council = {
      q: q, intent: cls.intent, team: cls.team.slice(), pool: cls.pool.slice(), info: cls.info,
      r1: {}, r2: {}, r2gen: false, r3gen: false, chair: 'chatgpt', finalNote: ''
    };
    S.viewStep = 1;
    renderStage();
    saveCouncil();
    scrollToEl('#stageCard');
    playRound1();
    toast(t('teamReady', { n: S.council.team.length }));
  }

  function startR2() {
    var c = S.council;
    if (!c || !c.team || !c.team.length) { toast(t('noQuestion')); return; }
    if (r1Count() < 1) {
      toast(t('r2NeedOne'));
      var first = document.querySelector('#bubbles1 .b-row');
      if (first) {
        first.classList.remove('shake'); void first.offsetWidth; first.classList.add('shake');
        scrollToEl(first);
      }
      return;
    }
    var fresh = !c.r2gen;
    c.r2gen = true; if (!c.r2) c.r2 = {};
    S.viewStep = 2;
    renderCut2();
    updateStatus();
    saveCouncil();
    $('#cut2').hidden = false;
    playCut(2);
    scrollToEl('#cut2');
    if (fresh && r1Count() === 1) toast(t('r2OneWarn'));
  }

  function startR3() {
    var c = S.council;
    if (!c || !c.team || !c.team.length) { toast(t('noQuestion')); return; }
    if (r1Count() < 1) { toast(t('r3NeedOne')); return; }
    var fresh = !c.r3gen;
    c.r3gen = true;
    S.viewStep = 3;
    renderCut3();
    updateStatus();
    saveCouncil();
    $('#cut3').hidden = false;
    playCut(3);
    scrollToEl('#cut3');
    if (fresh && r2Count() === 0) toast(t('r3NoR2Note'));
  }

  function useExample(id) {
    var ex = null;
    for (var i = 0; i < D.examples.length; i++) if (D.examples[i].id === id) ex = D.examples[i];
    if (!ex) return;
    $('#councilQ').value = ex.q[S.lang] || ex.q.ko;
    onCall();
  }

  /* ── 서비스 목록 ─────────────────────────────────────── */
  function svcHaystack(s) {
    return (s.name + ' ' + s.maker + ' ' + s.tags.join(' ') + ' ' + (s.desc.ko || '') + ' ' + (s.desc.en || '') + ' ' + (s.desc.ja || '')).toLowerCase();
  }
  function matchesSvc(s) {
    if (S.freeOnly && s.price !== 'free') return false;
    if (S.favOnly && S.favs.indexOf(s.id) < 0) return false;
    if (S.purpose) { var p = purposeById(S.purpose); if (!p || p.ids.indexOf(s.id) < 0) return false; }
    if (S.cat !== 'all' && s.cat !== S.cat) return false;
    var q = S.query.trim().toLowerCase();
    if (q) {
      var hay = svcHaystack(s);
      var tokens = q.split(/\s+/);
      for (var i = 0; i < tokens.length; i++) if (tokens[i] && hay.indexOf(tokens[i]) < 0) return false;
    }
    return true;
  }
  function serviceCardHTML(s) {
    var fav = S.favs.indexOf(s.id) >= 0;
    var priceTxt = t(s.price === 'free' ? 'priceFree' : (s.price === 'partial' ? 'pricePartial' : 'pricePaid'));
    return '<article class="svc-card" data-id="' + s.id + '" style="' + rcVars(s.color) + '">' +
      '<button type="button" class="star' + (fav ? ' on' : '') + '" data-id="' + s.id + '" aria-label="' + esc(fav ? t('starRemove') : t('starAdd')) + '" aria-pressed="' + (fav ? 'true' : 'false') + '">' + (fav ? '★' : '☆') + '</button>' +
      '<div class="svc-top"><div class="svc-emoji" aria-hidden="true">' + s.emoji + '</div>' +
      '<div class="svc-titles"><div class="svc-name">' + esc(s.name) + '</div><div class="svc-maker">' + esc(s.maker) + '</div></div></div>' +
      '<p class="svc-desc">' + esc(s.desc[S.lang] || s.desc.ko) + '</p>' +
      '<div class="svc-badges"><span class="b ' + s.price + '">' + esc(priceTxt) + '</span>' +
      (s.ko ? '<span class="b ko">' + esc(t('koBadge')) + '</span>' : '') +
      '<span class="b cat">' + esc(catLabel(s.cat)) + '</span></div>' +
      '<a class="svc-open" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(s.name + ' ' + t('openOfficial')) + '">' + esc(t('openOfficial')) + ' ↗</a>' +
      '</article>';
  }
  function renderServices() {
    var list = D.services.filter(matchesSvc);
    var countTxt = t('countTpl', { shown: list.length, total: D.services.length });
    if (S.purpose) { var p = purposeById(S.purpose); if (p) countTxt += '  ·  🎯 ' + t('purposeOn') + ' «' + t(p.key) + '»'; }
    $('#count').textContent = countTxt;
    $('#purposeClear').hidden = !S.purpose;
    var grid = $('#grid'), empty = $('#empty');
    if (!list.length) {
      grid.innerHTML = ''; empty.hidden = false;
      empty.textContent = (S.favOnly && S.favs.length === 0) ? t('emptyFav') : t('emptyAll');
      return;
    }
    empty.hidden = true;
    grid.innerHTML = list.map(serviceCardHTML).join('');
  }
  function renderCatChips() {
    var items = [{ id: 'all', emoji: '🗂️', key: 'catAll' }].concat(D.categories);
    $('#catChips').innerHTML = items.map(function (c) {
      return '<button type="button" class="chip' + (S.cat === c.id ? ' active' : '') + '" data-cat="' + c.id + '" role="tab">' + c.emoji + ' ' + esc(t(c.key)) + '</button>';
    }).join('');
  }
  function renderPurposeChips() {
    $('#purposeChips').innerHTML = D.purposes.map(function (p) {
      return '<button type="button" class="purpose-chip' + (S.purpose === p.id ? ' active' : '') + '" data-purpose="' + p.id + '">' + p.emoji + ' ' + esc(t(p.key)) + '</button>';
    }).join('');
  }

  /* ── 프롬프트 목록 ───────────────────────────────────── */
  function promptCardHTML(p) {
    var text = p.p[S.lang] || p.p.ko;
    var enc = encodeURIComponent(text);
    return '<article class="pr-card" data-id="' + p.id + '">' +
      '<div class="pr-top"><div class="pr-emoji" aria-hidden="true">' + p.emoji + '</div><div><div class="pr-title">' + esc(p.t[S.lang] || p.t.ko) + '</div><div class="pr-cat">' + esc(pcLabel(p.cat)) + '</div></div></div>' +
      '<pre class="pr-text">' + esc(text) + '</pre>' +
      '<div class="pr-actions">' +
      '<button type="button" class="copy" data-copy="pr:' + p.id + '">' + esc(t('copyBtn')) + '</button>' +
      '<a class="mini" href="https://chatgpt.com/?q=' + enc + '" target="_blank" rel="noopener noreferrer">ChatGPT ↗</a>' +
      '<a class="mini" href="https://claude.ai/new?q=' + enc + '" target="_blank" rel="noopener noreferrer">Claude ↗</a>' +
      '<a class="mini" href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer" data-copyopen="pr:' + p.id + '">Gemini ↗</a>' +
      '</div></article>';
  }
  function renderPromptCatChips() {
    $('#promptCatChips').innerHTML = D.promptCats.map(function (c) {
      return '<button type="button" class="chip' + (S.promptCat === c.id ? ' active' : '') + '" data-pcat="' + c.id + '" role="tab">' + c.emoji + ' ' + esc(t(c.key)) + '</button>';
    }).join('');
  }
  function renderPrompts() {
    var list = D.prompts.filter(function (p) { return S.promptCat === 'all' || p.cat === S.promptCat; });
    $('#promptGrid').innerHTML = list.map(promptCardHTML).join('');
  }

  /* ── 즐겨찾기 ────────────────────────────────────────── */
  function toggleFav(id) {
    if (!svcMap[id]) return;
    var i = S.favs.indexOf(id);
    if (i >= 0) S.favs.splice(i, 1); else S.favs.push(id);
    saveFavs();
    renderServices();
  }

  /* ── 언어/토글 ───────────────────────────────────────── */
  function applyI18n() {
    document.documentElement.lang = t('htmlLang');
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-ph]').forEach(function (el) { el.placeholder = t(el.getAttribute('data-i18n-ph')); });
    $$('.lang-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-lang') === S.lang); });
  }
  function syncToggles() {
    $('#freeOnly').classList.toggle('on', S.freeOnly);
    $('#freeOnly').setAttribute('aria-pressed', S.freeOnly ? 'true' : 'false');
    $('#favOnly').classList.toggle('on', S.favOnly);
    $('#favOnly').setAttribute('aria-pressed', S.favOnly ? 'true' : 'false');
  }
  function setLang(lang) {
    if (!I[lang]) return;
    S.lang = lang; lsSet(LS.lang, lang);
    renderAll();
  }
  function setTab(tab) {
    S.tab = tab;
    $$('.tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === tab;
      b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('#panelServices').hidden = tab !== 'services';
    $('#panelPrompts').hidden = tab !== 'prompts';
  }

  function renderAll() {
    applyI18n();
    $('#tabServicesN').textContent = D.services.length;
    $('#tabPromptsN').textContent = D.prompts.length;
    renderCatChips();
    renderPurposeChips();
    renderServices();
    renderPromptCatChips();
    renderPrompts();
    renderStage();
    setTab(S.tab);
    syncToggles();
  }

  /* ── 모드 바 · PRO 크레딧 안내 모달 (결제 기능 없음) ───────── */
  function openProModal() {
    var m = $('#proModal'); if (!m) return;
    m.hidden = false; document.body.classList.add('modal-open');
    var x = $('#proCloseX'); if (x) x.focus();
  }
  function closeProModal() {
    var m = $('#proModal'); if (!m || m.hidden) return;
    m.hidden = true; document.body.classList.remove('modal-open');
  }

  function autoGrow(el) {
    if (!el || el.tagName !== 'TEXTAREA') return;
    try { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 260) + 'px'; } catch (e) { /* ignore */ }
  }

  /* ── 이벤트 ──────────────────────────────────────────── */
  function bindEvents() {
    $$('.mode-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        /* 무료 모드(manual-bridge)만 활성. PRO(auto-credit)는 준비 중 → 안내 모달만 연다. */
        if (b.getAttribute('data-mode') === 'auto-credit') openProModal();
        else { closeProModal(); toast(t('freeModeOn')); }
      });
    });
    var pm = $('#proModal');
    if (pm) {
      pm.addEventListener('click', function (e) { if (e.target === pm) closeProModal(); });
      $('#proClose').addEventListener('click', closeProModal);
      $('#proCloseX').addEventListener('click', closeProModal);
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeProModal();
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target && e.target.id === 'councilQ') { e.preventDefault(); onCall(); }
    });

    document.addEventListener('click', function (e) {
      var el;
      if ((el = e.target.closest('.lang-btn'))) { setLang(el.getAttribute('data-lang')); return; }
      if ((el = e.target.closest('.tab'))) { setTab(el.getAttribute('data-tab')); return; }
      if ((el = e.target.closest('.star'))) { toggleFav(el.getAttribute('data-id')); return; }
      if ((el = e.target.closest('[data-copy]'))) {
        doCopy(getPrompt(el.getAttribute('data-copy'), el.getAttribute('data-role')), el);
        return;
      }
      if ((el = e.target.closest('[data-copyopen]'))) {
        /* 클립보드 복사 후 앵커 기본 동작(새 탭 열기)은 그대로 진행 */
        doCopy(getPrompt(el.getAttribute('data-copyopen'), el.getAttribute('data-role')));
        return;
      }
      if ((el = e.target.closest('.ex-chip'))) { useExample(el.getAttribute('data-ex')); return; }
      if ((el = e.target.closest('.rstep'))) {
        var st = parseInt(el.getAttribute('data-step'), 10);
        if (st === 1) scrollToEl('#stageCard');
        else if (st === 2) { if (S.council && S.council.r2gen) scrollToEl('#cut2'); else startR2(); }
        else if (st === 3) { if (S.council && S.council.r3gen) scrollToEl('#cut3'); else startR3(); }
        return;
      }
      if ((el = e.target.closest('[data-act]'))) {
        var act = el.getAttribute('data-act'), key = el.getAttribute('data-key');
        var row = el.closest('.b-row');
        if (!row) return;
        var panel = row.querySelector('[data-extra="' + act + '"]');
        if (!panel) return;
        var show = panel.hidden;
        panel.hidden = !show;
        if (act === 'ans') OPEN.ans[key] = show; else OPEN.prompt[key] = show;
        if (act === 'pm') {
          el.textContent = show ? t('promptHide') : t('promptShow');
          el.setAttribute('aria-expanded', show ? 'true' : 'false');
        }
        if (act === 'ans' && show) { var ta = panel.querySelector('textarea'); if (ta) setTimeout(function () { ta.focus(); }, 40); }
        return;
      }
      if ((el = e.target.closest('.chair-chip'))) {
        if (S.council && S.council.r3gen) {
          S.council.chair = el.getAttribute('data-chair');
          saveCouncil(); renderCut3();
        }
        return;
      }
      if ((el = e.target.closest('.chip[data-cat]'))) {
        S.cat = el.getAttribute('data-cat'); S.purpose = null;
        renderCatChips(); renderPurposeChips(); renderServices(); return;
      }
      if ((el = e.target.closest('.chip[data-pcat]'))) {
        S.promptCat = el.getAttribute('data-pcat'); renderPromptCatChips(); renderPrompts(); return;
      }
      if ((el = e.target.closest('.purpose-chip'))) {
        var id = el.getAttribute('data-purpose');
        S.purpose = (S.purpose === id) ? null : id;
        if (S.purpose) {
          S.cat = 'all'; S.query = '';
          var sEl = $('#search'); if (sEl) sEl.value = '';
          renderCatChips();
        }
        renderPurposeChips(); renderServices(); return;
      }
      if (e.target.closest('#purposeClear')) { S.purpose = null; renderPurposeChips(); renderServices(); return; }
      if (e.target.closest('#freeOnly')) { S.freeOnly = !S.freeOnly; lsSet(LS.free, S.freeOnly); syncToggles(); renderServices(); return; }
      if (e.target.closest('#favOnly')) { S.favOnly = !S.favOnly; syncToggles(); renderServices(); return; }
    });

    document.addEventListener('input', function (e) {
      var el = e.target;
      if (el.id === 'search') {
        S.query = el.value;
        if (el.value.trim() && S.purpose) { S.purpose = null; renderPurposeChips(); }
        renderServices(); return;
      }
      if (el.matches && el.matches('textarea.answer')) {
        if (!S.council) return;
        var round = el.getAttribute('data-answer'), role = el.getAttribute('data-role');
        if (round === 'r3') S.council.finalNote = el.value;
        else { if (!S.council[round]) S.council[round] = {}; S.council[round][role] = el.value; }
        el.classList.toggle('has', el.value.trim().length > 0);
        autoGrow(el);
        saveCouncil();
        syncRow(round, role);
        updateStatus();
        return;
      }
    });

    document.addEventListener('change', function (e) {
      var el = e.target;
      if (el.matches && el.matches('textarea.answer')) refreshDerived();
    });

    $('#councilCall').addEventListener('click', onCall);
    $('#replayBtn').addEventListener('click', function () { playRound1(); scrollToEl('#stageCard'); });
    $('#btnR2').addEventListener('click', startR2);
    $('#btnR3').addEventListener('click', startR3);
    $('#btnR3b').addEventListener('click', startR3);
    $('#addOne').addEventListener('click', function () {
      if (!S.council || S.council.team.length >= 4) return;
      var them = S.council.pool.shift();
      if (!them) return;
      S.council.team.push(them);
      saveCouncil();
      renderStage();
      playRound1();
      scrollToEl('#stageCard');
      toast('+' + svcMap[D.roles[them].ai].name + ' ' + t('addOneToast'));
    });
  }

  /* ── 초기화 ──────────────────────────────────────────── */
  function loadState() {
    var l = lsGet(LS.lang, 'ko'); if (I[l]) S.lang = l;
    var f = lsGet(LS.favs, []);
    if (Array.isArray(f)) S.favs = f.filter(function (id) { return !!svcMap[id]; });
    S.freeOnly = lsGet(LS.free, false) === true;
    var c = lsGet(LS.council, null);
    if (c && typeof c === 'object' && typeof c.q === 'string' && c.q.trim()) {
      var cls = classify(c.q);
      var team = cls.team.slice(), pool = cls.pool.slice();
      if (Array.isArray(c.team)) {
        var savedTeam = c.team.filter(function (r) { return cls.ranked.indexOf(r) >= 0; });
        if (savedTeam.length === 3 || savedTeam.length === 4) {
          team = savedTeam;
          pool = cls.ranked.filter(function (r) { return team.indexOf(r) < 0; });
        }
      }
      S.council = {
        q: c.q, intent: cls.intent, team: team, pool: pool, info: cls.info,
        r1: (c.r1 && typeof c.r1 === 'object') ? c.r1 : {},
        r2: (c.r2 && typeof c.r2 === 'object') ? c.r2 : {},
        r2gen: !!c.r2gen, r3gen: !!c.r3gen,
        chair: (c.chair && svcMap[c.chair]) ? c.chair : 'chatgpt',
        finalNote: typeof c.finalNote === 'string' ? c.finalNote : ''
      };
      if (c.viewStep === 1 || c.viewStep === 2 || c.viewStep === 3) S.viewStep = c.viewStep;
    }
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* offline shell is optional */ });
    });
  }

  function init() {
    if (window.CouncilEngine && window.CouncilEngine.current) S.mode = window.CouncilEngine.current;
    loadState();
    bindEvents();
    renderAll();
    registerSW();
  }

  window.AIHub = { classify: classify, state: function () { return S; }, engine: function () { return window.CouncilEngine || null; } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
