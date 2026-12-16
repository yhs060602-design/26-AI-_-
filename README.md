# 임한솔 · 카드뉴스 기획 스튜디오

인스타그램 카드뉴스 주제와 타깃을 입력해 공개 SNS 게시물 및 참고 밈을 분석하고 기획안을 만듭니다.

## 사용 방법
1. 주제, 타깃, 목적, 톤, 카드 장수를 입력합니다.
2. SNS 게시물의 원문과 반응을 확인하고 참고 자료를 추가합니다. 릴스는 문구와 맥락을 직접 적어 주세요.
3. 기획하기를 눌러 트렌드·밈 분석, 콘셉트, 카드별 카피와 디자인, 캡션을 확인합니다.
4. 결과를 복사하거나 TXT로 저장합니다.

## SNS 자료
- Bluesky 공개 인기 주제와 관련 게시물 수를 조회합니다. 주제만으로 밈의 유행을 단정할 수 없습니다.
- Mastodon은 mastodon.social의 공개 인기 게시물과 #meme, #memes, #밈, #유행어 타임라인에서 최근 7일 자료를 조회합니다. 서버별 표본이며 한국 인스타그램 전체의 유행을 대표하지 않습니다.
- Instagram은 Meta의 Instagram API with Facebook Login 해시태그 검색을 사용합니다. Cloudflare Pages 환경에 `IG_USER_ID`와 `IG_ACCESS_TOKEN`을 비밀 변수로 설정하면 #밈, #유행어, #릴스, #한국밈의 최근 공개 게시물을 조회합니다.
- Instagram Business 또는 Creator 계정과 연결된 Facebook 페이지, 승인된 토큰이 필요합니다. 앱 검토 및 Instagram Public Content Access, instagram_basic 등 필요한 권한은 [Meta 안내](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/hashtag-search)를 확인하세요. 해시태그는 7일간 최대 30개입니다. 최근 미디어는 24시간 범위이며 좋아요 수는 숨겨질 수 있습니다.
- 토큰은 코드에 넣지 마세요. 미설정 또는 API 오류 시 화면에 연결 상태를 표시합니다. 밈 관련 표현을 우선 표시하고 나머지는 전체 동향에 모읍니다. SNS 응답은 10분간 캐시될 수 있습니다.
- 게시물의 텍스트와 공개 반응 수만 분석합니다. 영상·음성은 자동 분석하지 않으며 표본만으로 유행을 단정할 수 없습니다.

## 배포
Cloudflare Pages에서 main 브랜치를 연결하고 빌드 출력 디렉터리를 `public`으로 설정합니다. Workers AI 바인딩 이름은 `AI`입니다. 입력은 기획 생성 시 Workers AI로 전달되며 앱은 별도 입력 저장소를 만들지 않습니다. 개인정보는 입력하지 마세요.

## 구조
- `public/index.html` 화면과 입력 양식
- `functions/_config.js` 모델과 기획 기준
- `functions/api/trends.js` SNS 조회
- `functions/api/ask.js` 기획 생성

## 디자인 백본과 한국어 동향
- 카드별 문구를 Canvas로 렌더링해 1080 × 1350 PNG로 저장합니다. 전체 ZIP도 지원합니다. 시안은 벡터 도형과 글자로 구성됩니다.
- SNS 자료는 한국어가 포함된 표본만 표시합니다. Instagram은 #밈, #유행어, #릴스, #한국밈의 최근 공개 미디어를 조회합니다. 언어와 해시태그로 한국 관련성을 추정하며 국가별 이용자 순위는 확인할 수 없습니다.
