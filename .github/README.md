# 한글 도구함

설치·가입 없이 브라우저에서 쓰는 한글 도구 모음입니다. 입력한 글은 서버로 보내지 않고 모두 브라우저 안에서 처리합니다.

**사이트: https://coconutwater9022.github.io/hangul-tools/**

| 도구 | 하는 일 |
|---|---|
| 글자수 세기 | 공백 포함·제외, 바이트(EUC-KR 2 / UTF-8 3), 줄바꿈을 2글자로 세는 기준, 남은 글자 |
| 자소 분리 복원 | 맥에서 넘어와 'ㅎㅏㄴㄱㅡㄹ'처럼 풀어진 글과 파일 이름을 완성형(NFC)으로 |
| 초성 추출 | '대한민국' → 'ㄷㅎㅁㄱ' |
| 내신 등급 계산기 | 고교 내신 5등급제: 동석차·중간석차, 등급컷 인원표, 학점 가중 평균, 성취도 |

설명 글: 자기소개서 글자수가 사이트마다 다른 이유, 맥 한글 파일 이름이 깨지는 이유, 내신 5등급제 등급 나누는 법.

## 개발

의존성이 없습니다. Node 18 이상.

```bash
node --test tests/*.test.js     # 단위 테스트
node build.js          # dist/ 생성
```

- `src/pages/**/*.html`: 페이지. 맨 위 주석에 title, description, scripts
- `src/assets/hangul.js`, `naesin.js`: 계산 로직 (브라우저·Node 공용)
- `main`에 올리면 GitHub Actions가 테스트, 빌드 후 Pages에 배포합니다.

관련: [hangul-nfc](https://github.com/coconutwater9022/hangul-nfc) (Python, 폴더 전체 이름 복원) · [hangul-count](https://github.com/coconutwater9022/hangul-count) (JS 라이브러리)

MIT License

## 응원하기

도움이 됐다면 [투네이션](https://toon.at/donate/watercoconut)으로 응원해 주세요. 후원은 선택이며 모든 기능은 계속 무료입니다.
