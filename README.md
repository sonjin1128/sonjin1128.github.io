# sonjin1128.github.io

Personal academic & rehabilitation robotics website for **Sungjin Bae, Ph.D.** — zero-build, single-source-of-truth dual-mode (**Human / Machine**) static site hosted directly on GitHub Pages.

- Live Site: <https://sonjin1128.github.io/>
- AI Agent Endpoint: <https://sonjin1128.github.io/llms.txt>

---

## 쉽게 수정하는 방법 (How to Update — 코딩/빌드 불필요)

별도 빌드 도구나 명령어 없이 **GitHub 웹사이트에서 파일만 수정하고 저장(Commit)**하면 약 30초~1분 뒤 자동으로 반영됩니다.

1. **소개 · 연구 · 논문 · 특허 · 그랜트 · CV 수정**:
   - [`data/profile.js`](data/profile.js) 파일 1곳만 수정하세요.
   - Human 화면과 Machine 모드(Markdown / BibTeX / JSON)가 동시에 최신화됩니다.
2. **최신 CV PDF 교체**:
   - `assets/Sungjin-Bae-CV.pdf`를 최신 NIH-style CV PDF로 덮어쓰기(파일명 유지)하면 다운로드 버튼에 즉시 반영됩니다.
3. **연구 데모 영상/GIF 추가**:
   - `assets/media/` 폴더에 `.mp4` 또는 `.gif` 파일을 올린 뒤, `data/profile.js`의 해당 연구 항목에서 `mediaSrc: 'assets/media/파일명.mp4'`만 입력하면 기본 엔지니어링 다이어그램 대신 영상이 표시됩니다.
4. **테마 색감 테스트**:
   - `styles/main.css`에 `warm-editorial`, `precision-dark` 프리셋 토큰이 미리 준비되어 있어 `index.html`의 `<html>` 태그에 `data-theme="warm-editorial"` 등을 넣어 언제든 실험할 수 있습니다.

5. **CSS/JS를 고친 뒤 (캐시 갱신)**:
   - `index.html`과 `scripts/app.js`에 있는 `?v=20261221l` 값을 새 날짜로 모두 바꿔 주세요. 휴대폰이 예전 파일을 계속 쓰는 것을 막아 줍니다. (`data/profile.js` 내용만 바꿀 때도 바꿔 주면 즉시 반영됩니다.)
