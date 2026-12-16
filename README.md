# 1인 창업가 과정 · 1주차 강의 포털

KAIST 창업원 **「1인 창업가 과정」 1주차 1~4강**을 학생들이 한 곳에서 읽고, 찾고, 과제까지 작성할 수 있는 반응형 정적 웹사이트입니다.

- **라이브:** https://solopreneur-week1.vercel.app
- **저장소:** https://github.com/cmj6517/solopreneur-week1 (public)
- **작업 사본:** `projects/solopreneur-week1/`

## 학생 편의 기능

| 기능 | 설명 |
|---|---|
| 1~4강 전환 탭/사이드바 | 데스크톱은 왼쪽 사이드바, 모바일은 상단 스티키 탭. `#lec1`~`#lec4` 해시 라우팅 |
| 강의자료 슬라이드 뷰(기본) | 강의를 고르면 01~12·13장 번호 칩 + 이전 장/다음 장 버튼 + 키보드 `←`/`→`로 한 장씩 16:9 강의자료 카드(`01 / 12` 배지 · 제목 · 핵심 요약 · 도표/시각화 블록)를 봅니다 |
| 전체 장 한눈에 보기 | `전체 장 한눈에 보기` 토글로 01장부터 마지막 장까지 스크롤 복습. 장 번호 칩으로 바로 이동 |
| 키워드 검색 | 상단 검색창. 1~4강 전체의 슬라이드 제목·리드·핵심 요약·시각화 블록 내용을 검색, 결과 클릭 시 해당 강의·해당 장 슬라이드로 바로 점프·`<mark>` 강조 |
| 1주차 실전 과제 워크시트 | `#worksheet` — 일상 불편함 3가지 → 타깃·고통·해결책 정리 (+ 선택: 적합도 빠른 점검 4가지). `localStorage` 자동 저장, 인쇄/PDF 저장 |
| 자료실 | 1~4강 강의자료 PDF(1·2강 12쪽, 3·4강 13쪽)·강의음성 MP3 바로 보기/듣기/다운로드 (`#materials`) |
| 반응형 | 1440px 데스크톱 · 390px 모바일 검증(가로 넘침 0, 콘솔 오류 0) |

## 폴더 구조

```
projects/solopreneur-week1/
├── index.html              # 셸(헤더·검색·사이드바·워크시트·푸터)
├── assets/
│   ├── styles.css          # 디자인 시스템(밝은 KAIST 창업원 학습 포털 스타일)
│   ├── app.js              # 렌더링 · 해시 라우팅 · 검색 · 워크시트
│   ├── fonts/PretendardVariable.woff2
│   └── docs/
│       ├── lecture1-slides.pdf / lecture1-audio.mp3   # 1강 강의자료 PDF·음성 (최신본, BGM 적용 MP3)
│       ├── lecture2-slides.pdf / lecture2-audio.mp3   # 2강 강의자료 PDF·음성 (최신본, BGM 적용 MP3)
│       ├── lecture3-slides.pdf / lecture3-audio.mp3   # 3강 강의자료 PDF·음성 (13쪽 · 10분 02초)
│       └── lecture4-slides.pdf / lecture4-audio.mp3   # 4강 강의자료 PDF·음성 (13쪽 · 10분 01초)
├── data/
│   ├── registry.js         # window.W1.register() 레지스트리
│   └── lecture1.js ~ lecture4.js  # 강의별 슬라이드·핵심 요약·시각화 데이터 (1~4강 전체 공개)
├── vercel.json
└── README.md
```

## 강의 데이터 구조 (`data/lectureN.js`)

```js
window.W1.register({
  id: "lec2", no: 2, label: "2강",
  title: "...", subtitle: "...", duration: "10분 00초",
  status: "ready" | "preview" | "planned",
  statusText: "강의 자료 공개" | "자료 업데이트 예정",
  summary: "...", objectives: [...], keywords: [...],
  materials: [
    { type: "pdf",   title: "...", meta: "...", href: "assets/docs/...", download: "원본파일명.pdf" },
    { type: "audio", title: "...", meta: "...", href: "assets/docs/...", download: "원본파일명.mp3" }
  ],
  slides: [
    {
      n: 1, eyebrow: "WEEK 01 · LECTURE 02",
      title: "...", lead: "...",
      summary: ["핵심 요약 1", "핵심 요약 2"],
      blocks: [ /* 시각화 블록 */ ]
    }
  ],
  next: { label: "다음 강의 · 3강", title: "...", desc: "...", href: "#lec3" }
});
```

### 시각화 블록(`blocks`) 종류

`cover` · `agenda` · `duo` · `cards` · `tiles` · `steps` · `checks` · `numlist` · `formula` ·
`compare` · `roadmap` · `mindset` · `assign` · `stats` · `margin` · `curve` · `timetable` ·
`table` · `callout` · `bullets` · `next`

문자열 안의 `**강조**` 는 자동으로 굵게 표시됩니다. 렌더러는 `assets/app.js` 의 `renderBlock()` 참고.

## 강의 자료 업데이트 방법

1. 완성된 강의 자료를 `assets/docs/` 에 복사합니다 (예: `lecture3-slides.pdf`, `lecture3-audio.mp3`).
2. `data/lectureN.js` 의 `status`·`statusText`·`materials`·`slides` 를 완성된 `deck.html` 내용으로 갱신합니다.
3. `git add -A && git commit -m "..." && git push origin main` → Vercel `main` 자동 배포.

> 2026-12-16 기준: **1~4강 전체 공개**(슬라이드 강의자료·PDF·MP3). 강의 스크립트·상세 노트 화면과 `data/transcripts.js` 는 제거되어 화면에 노출되지 않습니다(검색 인덱스에도 미포함).
> - 3강: 13슬라이드 · 강의자료 PDF 13쪽 · 강의음성 MP3 10분 02초
> - 4강: 13슬라이드 · 강의자료 PDF 13쪽 · 강의음성 MP3 10분 01초
> - 1·2강: 12슬라이드 · 최신 PDF와 BGM 적용 MP3

## 배포

- GitHub `cmj6517/solopreneur-week1` (public, `main`) → Vercel 프로젝트 `solopreneur-week1` 자동 배포.
- 정적 사이트이며 빌드 단계가 없습니다. `vercel.json` 은 `cleanUrls` 와 캐시·보안 헤더만 설정합니다.
- 1~4강 PDF(1·2강 4.8MB, 3강 5.4MB, 4강 4.2MB)·MP3(1강 15.1MB, 2강 14.5MB, 3·4강 14.4MB)는 저장소·Vercel 정적 호스팅 한도 내에 포함했습니다. 강의 영상(MP4)은 용량이 커서 사이트에 올리지 않았습니다.
- 강의 자료 원본: `downloads/1인창업가과정_1주차_[2·3·4강_]강의자료.pdf`·`..._강의음성.mp3`, `tmp/lecture/`, `tmp/lecture_w1_p2/`, `tmp/lecture_w1_p3/`, `tmp/lecture_w1_p4/`.

## 검증

- `.qa/qa.py` — Playwright(Chromium) 자동 점검: 데스크톱 1440×900 · 모바일 390×844, 1~4강 장별 넘기기(01→마지막 장)·키보드 ←/→·전체 장 한눈에 보기·장 칩 이동·검색 점프·딥링크·자료실·워크시트 자동 저장/재불러오기/인쇄 PDF/초기화·8개 PDF/MP3 자산 응답, 콘솔 오류 0·가로 넘침 0·'스크립트/상세 노트' 문구 미노출·`data/transcripts.js` 미로드 확인.
- 실행: `LD_LIBRARY_PATH=/workspace/tmp/chroot/usr/lib/x86_64-linux-gnu python3 .qa/qa.py`
- 결과: `console errors 0`, `pageerrors 0`, `bad responses 0`, 모든 화면 `scrollWidth == clientWidth`.
