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
   - AI가 읽는 `llms.txt`만 따로 만드는 파일입니다. `node tools/llms.mjs`를 한 번 실행하면 같은 내용으로 새로 써집니다.
2. **최신 CV PDF 교체**:
   - `assets/Sungjin-Bae-CV.pdf`를 최신 NIH-style CV PDF로 덮어쓰기(파일명 유지)하면 다운로드 버튼에 즉시 반영됩니다.
3. **그림 대신 실제 사진/영상 넣기**:
   - `assets/media/` 폴더에 `.jpg`, `.png`, `.gif`, `.mp4` 파일을 올린 뒤, `data/profile.js`의 해당 연구 항목에 `mediaSrc: 'assets/media/파일명.mp4'`와 `mediaCaption: '설명'`을 넣으면 움직이는 그림 대신 표시됩니다.
   - 움직이는 그림은 `scripts/figures.js`(동작), `scripts/figures3d.js`(로봇 세 개의 동작), `scripts/figures-info.js`(설명글, 출처, 화면에 멈춰 있는 길이 `pin`, 저절로 도는 그림의 시간표 `round`), `scripts/figures-story.js`와 `scripts/story3d.js`(첫 화면 바로 다음, 컵과 도미노 이야기: 글은 `data/profile.js`의 `story`), `scripts/clay3d.js`와 `scripts/stage3d.js`(입체 장면을 그리는 엔진), `scripts/rig.js`(캐릭터 A3의 관절), `scripts/shapes.js`(컵, 테이블 같은 간단한 모양), `data/a3.js`(캐릭터 A3), `scripts/figures-loop.js`(컵을 드는 A3와 연구 여섯 개로 가는 지도), `scripts/figures-tap.js`(힘줄 두드리기, 반사가 시작되는 깊이), `scripts/skin.js`(피부와 실제 모양의 팁), `scripts/figures-teams.js`(근육 팀), `scripts/figures-air.js`(저산소 연구), `scripts/steps.js`(한 번 밀면 한 단계씩 넘어가는 동작), `data/art.js`(뇌, 지도 선 그림), `data/bodies.js`(사람 그림 속 신경과 근육의 위치), `data/robots.js`(로봇 세 개의 입체 모델)에 있습니다. A3 그림은 `assets/figures/people/`에 있습니다.
   - `assets/figures/`의 `story`, `hand`, `shoulder`, `speed`는 입체 그래픽을 못 쓰는 브라우저에서 대신 보이는 정지 화면이고, `map-*` 4장은 뇌 위에 겹치는 활성 지도입니다.
   - 화면 효과(첫 화면 신호, Philosophy 점, 왼쪽 점 막대, Vision 글자)는 `scripts/fx.js` 맨 위 `FX` 스위치에서 하나씩 끌 수 있습니다.
   - 논문과 특허마다 그림과 쉬운 한 줄이 붙어 있습니다. 한 줄은 `data/profile.js`의 `line`, 그림은 `picture`이고, 그림 자체는 `scripts/cards.js`에 있습니다(모두 멈춰 있는 그림). 그림과 목록을 오가는 동작은 `scripts/pubs.js`입니다. 새 논문을 넣을 때 이 두 값은 없어도 됩니다. 그림이 없으면 종이 그림이, 한 줄이 없으면 제목만 나옵니다.
4. **색 바꾸기**:
   - `styles/main.css` 맨 위에 모든 색이 모여 있습니다. 파랑을 바꾸려면 `--accent`(버튼, 링크)와 `--tone-1`, `--tone-2`, `--tone-3`(큰 글자의 진한 파랑, 파랑, 밝은 파랑)을 함께 바꾸세요.
   - 빨강과 초록은 그림 안에서만 뜻(반사, 감각)을 가지고 쓰며 `scripts/draw.js`에 있습니다.

5. **CSS/JS를 고친 뒤 (캐시 갱신)**:
   - `index.html`과 `scripts/` 폴더의 모든 파일에 있는 `?v=20261231c` 값을 새 날짜로 모두 바꿔 주세요. 휴대폰이 예전 파일을 계속 쓰는 것을 막아 줍니다. (`data/profile.js` 내용만 바꿀 때도 바꿔 주면 즉시 반영됩니다.)

---

## Figure credits

- Numbers and mechanisms: the papers and patents linked under each figure.
- Robots: solid models built for this site from the drawings in patents KR 10-1866253 and KR 10-2084168 and from Bae et al. 2017, Fig. 1. They show how the mechanisms work; they are not the original CAD. In the films the proportions are those of the patents; in the moving figures and on the cards some lengths, widths and roundings are fitted to A3.
- The green person, A3: character model provided by Sungjin Bae. Shape and colour are unchanged; it is only turned at its joints. In the pictures that show brain, nerves or muscles its skin is see-through. For the scenes drawn live it has fewer triangles (30,000 of 123,360; the surface moves by at most 0.06 % of its height). The hands in the rhythm game: MakeHuman base mesh (CC0).
- The brain inside A3: softened from [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy) (CC BY-SA 4.0), which builds on BodyParts3D, © The Database Center for Life Science, licensed under CC Attribution 4.0 International. The pictures made with it (`loop`, `tap` and `breath-x` in `assets/figures/people/`, and the outlines in `data/bodies.js`) are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Low-oxygen study: numbers from the authors' poster at Neuroscience 2026 (LBP070.02). How low oxygen may act on the spinal cord: after Vose et al. 2022, Exp Neurol 347:113891.
- Tendon tapper: modeled after the device in Chardon et al. 2014, Fig. 1, and Bae et al. 2025, Fig. 1.
- The story of the cup: dominoes as a picture for the chain from wish to movement; schematic, not to scale.
- Brain activity maps: redrawn by eye after Bae & Park 2023, Fig. 4a, and scaled to the values in Bae et al. 2017, Fig. 3. Illustrations, not data. The small pictures beside the publications are simplified sketches of each message.
- Brain: line drawing of the fsaverage cortical surface (FreeSurfer), as packaged with Nilearn.
- Map: Natural Earth (public domain).
