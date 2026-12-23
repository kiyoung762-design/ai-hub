/* AI모아ON — Council Engine (토론 실행 모드 추상화)
 * ---------------------------------------------------------------------------
 * 이 파일은 "무료(직접 토론)"와 "PRO 크레딧 자동 토론"을 같은 UI 위에서
 * 갈아끼울 수 있는 얇은 어댑터 계층이다.
 *
 *  mode = 'manual-bridge'  (현재 기본·유일하게 활성)
 *          - 서버 0원 / 정적 GitHub Pages.
 *          - 이 앱은 프롬프트만 만들고, 사용자가 각 AI 공식 사이트에서 실행한다.
 *          - 크레딧 차감 없음. API 키 없음. 네트워크 호출 없음.
 *
 *  mode = 'auto-credit'    (향후 · 준비 중)
 *          - 백엔드 프록시가 TOP 3 AI의 3라운드(각자 의견 → 교차 반박 → 최종 합의)를
 *            자동 호출하고 질문당 크레딧을 차감하는 유료 모드.
 *          - 이 저장소에는 구현이 없다. 아래 autoCredit 은 "서버 계약(contract)"만
 *            정의한 스텁이다. 브라우저에는 어떤 API 키도 두지 않는다.
 *          - createRun() 은 지금은 항상 거부(reject)된다.
 *            → 가짜 AI 응답을 생성하는 코드는 이 앱 어디에도 없다.
 *
 * 백엔드 구현 시 계약(초안):
 *   POST {endpoint}
 *   headers: Authorization: Bearer <user session token>, Content-Type: application/json
 *   body: {
 *     mode: 'auto-credit',
 *     locale: 'ko' | 'en' | 'ja',
 *     question: string,
 *     intent: string,                 // 8+ 의도 분류 결과
 *     team: [roleKey, roleKey, roleKey],  // TOP 3 (필요 시 +1)
 *     rounds: 3,
 *     answers: { r1?: {role:text}, r2?: {role:text} }  // 재개(resume)용
 *   }
 *   response 200: {
 *     councilId: string,
 *     creditsCharged: number,
 *     creditsRemaining: number,
 *     rounds: [
 *       { round: 1, members: [{ role, ai, answer }] },
 *       { round: 2, members: [{ role, ai, critique, revisedAnswer }] },
 *       { round: 3, chair: { ai, consensus } }        // ①합의 핵심 ②쟁점·트레이드오프 ③최종 1안 ④체크리스트 3~5 ⑤불확실성
 *     ]
 *   }
 *   errors: 402 insufficient_credits · 401 unauthorized · 429 rate_limited
 *           503 upstream_unavailable · 504 upstream_timeout
 */
(function () {
  'use strict';

  var MODES = { MANUAL: 'manual-bridge', AUTO: 'auto-credit' };

  function EngineNotAvailableError(message) {
    this.name = 'EngineNotAvailableError';
    this.message = message || 'auto-credit mode is not available yet';
  }
  EngineNotAvailableError.prototype = Object.create(Error.prototype);

  /* 정책 초안 — 가격/구성은 출시 시 확정. 이 앱에는 결제 기능이 없다. */
  var CREDIT_POLICY = {
    status: 'coming-soon',                     // 'coming-soon' | 'live'
    launchNote: {
      ko: '준비 중 · D-U-N-S/PG 연동 후 오픈 예정',
      en: 'Coming soon · opens after D-U-N-S/PG integration',
      ja: '準備中 · D-U-N-S/PG連携後に公開予定'
    },
    unit: 'credit',
    // 질문 1건 = TOP 3 AI × 3라운드 자동 호출 → 예상 3크레딧 (초안)
    estimatedCreditsPerQuestion: 3,
    examplePackages: [                          // 예시 · 출시 예정 안내 전용 (결제 불가)
      { id: 'starter', credits: 100, approxQuestions: 33 },
      { id: 'pro', credits: 300, approxQuestions: 100 },
      { id: 'team', credits: 1000, approxQuestions: 333 }
    ]
  };

  var ENGINE = {
    version: '1.0.0',
    modes: MODES,
    /** 현재 활성 모드. 유료 모드가 열리면 이 값과 autoCredit.available 만 바꾸면 된다. */
    current: MODES.MANUAL,
    capabilities: {
      'manual-bridge': {
        label: 'free', server: false, requiresAuth: false, autoRun: false,
        costPerQuestion: 0, available: true, status: 'live'
      },
      'auto-credit': {
        label: 'pro', server: true, requiresAuth: true, autoRun: true,
        costPerQuestion: CREDIT_POLICY.estimatedCreditsPerQuestion,
        available: false, status: 'coming-soon'
      }
    },
    creditPolicy: CREDIT_POLICY,

    /** 향후 백엔드+P/G 연동 시 autoEndpoint만 주입하면 되는 설정 훅 */
    autoEndpoint: null,
    configure: function (opts) {
      if (!opts || typeof opts !== 'object') return;
      if (typeof opts.autoEndpoint === 'string') this.autoEndpoint = opts.autoEndpoint;
      if (opts.enableAuto === true && this.autoEndpoint) {
        this.capabilities['auto-credit'].available = true;
        this.capabilities['auto-credit'].status = 'live';
        this.current = MODES.AUTO;
      }
    },

    /** 예상 크레딧 (질문 1건 기준) — UI 안내용 숫자 계산만 한다. */
    estimateCredits: function (ctx) {
      var members = (ctx && ctx.team && ctx.team.length) ? ctx.team.length : 3;
      var rounds = (ctx && ctx.rounds) ? ctx.rounds : 3;
      var base = CREDIT_POLICY.estimatedCreditsPerQuestion;
      // 기준: 3명 × 3라운드 = 3크레딧. 인원이 늘면 비례(초안).
      return Math.max(1, Math.round(base * (members / 3) * (rounds / 3)));
    },

    /** 현재 모드가 서버 자동 실행을 지원하는지 */
    canAutoRun: function () {
      return this.current === MODES.AUTO && this.capabilities['auto-credit'].available === true && !!this.autoEndpoint;
    },

    /**
     * auto-credit 어댑터 (스텁). 지금은 항상 거부하며, 가짜 응답을 만들지 않는다.
     * 구현이 붙으면 fetch(this.autoEndpoint, {...}) 로 바꾼다. API 키는 절대 브라우저에 두지 않는다.
     */
    autoCredit: {
      get available() { return ENGINE.capabilities['auto-credit'].available === true && !!ENGINE.autoEndpoint; },
      createRun: function (payload) {
        if (!ENGINE.canAutoRun()) {
          return Promise.reject(new EngineNotAvailableError('auto-credit mode is coming soon'));
        }
        var headers = { 'Content-Type': 'application/json' };
        return fetch(ENGINE.autoEndpoint, {
          method: 'POST',
          credentials: 'include',
          headers: headers,
          body: JSON.stringify({
            mode: 'auto-credit',
            locale: payload && payload.locale,
            question: payload && payload.question,
            intent: payload && payload.intent,
            team: payload && payload.team,
            rounds: 3,
            answers: payload && payload.answers || {}
          })
        }).then(function (res) {
          if (!res.ok) throw new Error('auto-credit request failed: HTTP ' + res.status);
          return res.json();
        });
      }
    },

    EngineNotAvailableError: EngineNotAvailableError
  };

  window.CouncilEngine = ENGINE;
})();
