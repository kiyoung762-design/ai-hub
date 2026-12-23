# 🤖 AI모아ON — 무료 AI 45종 · AI 연합 회의실 (3파전 토론)

다온소프트(DAONSOFT)의 **올인원 AI 허브** 정적 웹앱입니다.
라이브: <https://kiyoung762-design.github.io/ai-hub/>

## 무엇이 들어 있나

- **🤝 AI 연합 회의실 (Multi-AI Council) — 적합도 TOP 3 정예 3파전**
  - 질문을 던지면 **의도 분류(13종)** + **역할별 키워드 적중**을 점수화해 **적합도 TOP 3 AI가 기본 출전**합니다.
    각 카드에 `적합도 XX%` 배지(카운트업)와 한 줄 출전 이유(예: "실시간 출처 검색·팩트체크 최강")가 붙습니다.
  - 원할 때만 **`+ 1명 더 참전`**(4번째 후보 1명)을 추가할 수 있고, 기본 화면은 3장 카드입니다.
  - **의도 13종**: 사업·수익화 / 법률·계약 / 코딩·기술 / 글쓰기·기획 / 마케팅·영상·숏츠 / 검색·팩트체크 / 디자인·이미지 / 번역·외국어 / 음악·음성 / 계산·수리 / **한국어 글쓰기** / **국내 행정·생활·공공** / 일상·일반.
  - **국내 질문 우선 편성**: 행정·공공·부동산·금융·혜택 질문이면 **모두의 AI 톡톡박사 · 이음큐브 · 뤼튼**이, 한국어 글쓰기 질문이면 **뤼튼(+에이닷올)**이 TOP 3에 자연스럽게 올라옵니다.
  - **3라운드 토론 스테퍼**: `① 각자 의견` → `② 서로 반박·질문` → `③ 최종 합의 결론` (클릭해 이동)
    1. **① 각자 의견** — 출전 3곳의 역할별 최적화 프롬프트 + 답변 붙여넣기(자동 저장) + **💬 1라운드 답변 모아보기 말풍선 타임라인**
    2. **② 서로 반박·질문** — 붙여 넣은 답변들을 합쳐 교차 검증 프롬프트 자동 생성:
       `① 사실·논리 빈틈 ② 놓친 비용·리스크 ③ 서로 상충하는 쟁점 ④ 더 나은 대안 + 반박 질문` + **🔥 2라운드 말풍선 타임라인** + 보완 답변 붙여넣기
    3. **③ 최종 합의 결론** — 의장 AI(선택)가 `① 전원 합의한 핵심 ② 끝내 갈린 쟁점과 트레이드오프 ③ 가장 현실적인 최종 1안 ④ 당장 할 실행 체크리스트 3~5개 ⑤ 남은 불확실성` 형식으로 종합 + 최종 메모 + **👑 황금 테두리 결론 선언 말풍선**
  - **가짜 AI 답변을 만들지 않습니다.** 답변을 붙이지 않은 칸은 가벼운 안내 말풍선("이 AI의 답변을 여기에 붙여 넣으면 말풍선으로 합류해요")만 보입니다.
    프리필(`?q=`)이 실제로 동작하는 곳(ChatGPT, Claude, Perplexity, Grok)은 바로 열기 링크, 나머지는 클립보드 자동 복사 + 공식 사이트 열기.
- **🎞️ 모션·연출** (순수 CSS 키프레임, `prefers-reduced-motion` 존중)
  - `🚀 연합 호출`: 0.95초 레이더 스캔("질문 의도 분석 중… → 적합도 계산·TOP 3 선발 중… → TOP 3 선발 완료!") → 카드 순차 팝인 + 적합도 카운트업 + 네온 림라이트 호흡
  - 라운드 전환: ② 교차 스캔·스윕("⚡ 쟁점 분석 중…") / ③ 로열 골드 수렴 글로우("👑 합의 도출 중…")
  - 말풍선 스태거 팝인, 복사 성공 체크 모션 + 떠 있는 토스트, 탭 페이드/슬라이드
- **🆓 무료(직접 토론) / ⚡ PRO 자동 토론(준비 중)** — 상단 모드 바
  - 현재는 **무료 모드(manual-bridge, 서버비 0원)**만 동작합니다.
  - PRO를 누르면 **예고용 안내 모달**: 무료 vs PRO 비교표, 예상 크레딧 패키지 예시, `준비 중 · D-U-N-S/PG 연동 후 오픈 예정`. **결제 버튼·가짜 결제 없음.**
- **AI 서비스 45종** — 2026-12-23 공식 주소를 하나씩 확인해 수록. **유료 전용 서비스 0건** (무료 28 · 부분무료 17; 카드 없이 무료 플랜/무료 크레딧으로 바로 사용 가능한 곳만).
  - 💬 대화·글쓰기 10 (ChatGPT, Claude, Gemini, Grok, DeepSeek, Qwen, 뤼튼 Wrtn, DeepL, 파파고, **에이닷올 (A.ll)**)
  - 🔍 검색·조사 7 (Perplexity, NotebookLM, Liner, **Solar Chat**, **네이버 AI탭**, **모두의 AI 톡톡박사**, **이음큐브**)
  - 🎨 이미지 6 (Bing Image Creator, Ideogram, Leonardo AI, Recraft, Adobe Firefly, Microsoft Designer)
  - 🎬 영상 7 (Google Flow, Kling AI, Runway, Luma Dream Machine, Hailuo AI, Sora, Pika)
  - 🎵 음악·음성 4 (Suno, ElevenLabs, Typecast, Vrew)
  - 📄 문서·PPT 5 (Gamma, Napkin AI, Notion AI, Canva, 미리캔버스)
  - 💻 코딩·자동화 6 (Cursor, v0, Lovable, Bolt.new, Google AI Studio, Zapier)
  - **국내 서비스 11곳**: 뤼튼, 파파고, 에이닷올, **모두의 AI 톡톡박사**(`https://ai4all.kakao.com/`, 소개 `https://ax.kt.com/eeumcube`), **이음큐브**(`https://eeumcube.daum.net/moai?w=ai`), Solar Chat, 네이버 AI탭, Liner, Typecast, Vrew, 미리캔버스.
  - **삭제/제외**: 유료 전용 `Midjourney`, 구독 장벽 `Google Vids`, `GitHub Copilot` → 무료 대안으로 교체. **CLOVA X**(2026-04-09 서비스 종료·도메인 소멸), **ChatEXAONE**(베타 종료), **카나나**(카카오톡 앱 전용 → '모두의 AI 톡톡박사'로 반영), Google ImageFX/Whisk(Flow로 통합).
- **🎯 목적별 무료 최강** 빠른 선택 칩 8종 · **💡 프롬프트 템플릿 24종** · **⭐ 즐겨찾기 · 검색 · 무료만 보기** · **KO/EN/JA** · **PWA** · `privacy.html`

## 아키텍처

```
index.html            화면 (모드 바, 회의실 3라운드+스캔 오버레이+말풍선 타임라인, 탭, PRO 모달)
styles.css            딥 네이비 #0b1020 + 로열 골드 #f5c542 + 시안 #38bdf8 + 모션 키프레임
js/data.js            45개 서비스 · 13개 의도 · 16개 역할/이유 · 프롬프트 24종 (i18n 3개 언어)
js/i18n.js            KO/EN/JA 문자열 + 역할별/2·3라운드 프롬프트 템플릿
js/council-engine.js  실행 모드 추상화 (manual-bridge ↔ auto-credit 계약 · API 키 0)
js/app.js             의도 분류·적합도 TOP3 편성, 프롬프트 생성, 말풍선, 모션, 필터·즐겨찾기, 모달
sw.js                 서비스 워커 (aihub-shell-v2 캐시)
privacy.html          개인정보처리방침 (KO/EN/JA)
```

### Council Engine 모드 (js/council-engine.js)
| 모드 | 상태 | 서버 | 비용 | 설명 |
|---|---|---|---|---|
| `manual-bridge` | ✅ 활성 (기본) | 없음 | 0원 | 프롬프트만 생성 → 사용자가 각 AI 공식 사이트에서 실행. 현재 이 앱은 이 모드만 동작. |
| `auto-credit` | 🕓 준비 중 | 백엔드 프록시 | 질문당 크레딧(초안 3) | 서버가 TOP 3 AI의 3라운드를 자동 호출하고 크레딧 차감. **인터페이스 계약 스텁만 존재** |

- `CouncilEngine.autoCredit.createRun()` 은 지금 항상 `EngineNotAvailableError` 로 거부합니다.
- **API 키를 브라우저에 두지 않습니다.** 서버 계약(POST 엔드포인트, 요청/응답 스키마, 402/429/503 오류)은 파일 상단 주석에 문서화되어 있고, 백엔드·PG·D-U-N-S 연동 후 `configure({ autoEndpoint })` 만 주입하면 됩니다.
- 가짜 AI 응답 생성 코드는 어디에도 없습니다.

## 검증

Playwright(Chromium)로 모바일 390×844 · PC 1280×800 실브라우저 검증:
- 의도 분류 17문항(13개 의도 + 국내 4문항), TOP 3 고유 역할, 적합도 61~99%, 출전 이유
- 카테고리/무료만/검색/목적 칩/즐겨찾기(새로고침 유지), 프롬프트 24종·복사, KO/EN/JA
- ①→②→③ 프롬프트 생성 구조·클립보드 복사·localStorage 저장/복원, +1명 더 참전
- 말풍선 타임라인(빈 안내 → 붙여넣기 시 말풍선 합류), 3라운드 결론 선언 버블
- PRO 모달(결제 버튼 0·링크 0), CouncilEngine 스텁 거부, 외부 요청 0, 콘솔 에러 0, 가로 오버플로 0, SW activated

## 배포

```bash
cd ai-hub
git add -A && git commit -m "..." && git push origin main
# GitHub Pages: main / (root) → https://kiyoung762-design.github.io/ai-hub/
```

© 2026 DAONSOFT · 김기영 · 사업자등록번호 428-17-02859 · kiyoung762@gmail.com
