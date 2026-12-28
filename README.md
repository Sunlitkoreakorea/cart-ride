# 카트 라이드

로블록스의 카트 라이드 장르를 브라우저로 옮긴 3D 게임. https://sunlitkoreakorea.github.io/cart-ride/

구간 12개, 선로 37 km: 초원, 용암 공장, 놀이공원, 장난감 방, 끊어진 협곡, 뉴욕, 바닷속, 거인, 설산, 옛 신전, 우주, 결승. 저장 지점은 42곳.

## 조작

| | 키보드 | 휴대폰 |
|---|---|---|
| 속도 올리기, 내리기 | W, S | ▲ ▼ |
| 출발, 정지 | Space | 가운데 단추 |
| 기울이기 | A, D | ◀ ▶ |
| 내리기 | E | 내리기 |
| 시점 바꾸기 | V | |
| 구간 처음부터 | R | ↻ |

선로는 곡선이 아니라 짧은 직선 조각이라, 굽은 곳을 빠르게 지나면 이음매의 턱에 걸려 탈선한다. 굽은 쪽으로 기울이면 조금 더 버틴다.

## 같이 타기

첫 화면의 '같이'에서 방을 만들고 네 글자 코드나 주소를 보내면 여섯 명까지 같이 탄다. 친구 카트를 뒤에서 밀거나 받아서 떨어뜨릴 수 있고, 내려서 친구 카트에 올라타면 그 카트의 속도 단추를 누를 수 있다. 얹힌 사람은 A와 D를 번갈아 눌러 떨어뜨린다. 1~4는 한마디, 앞선 친구 이름 옆의 '따라가기'는 그 친구의 저장 지점에서 다시 시작한다.

달리는 모습은 브라우저끼리 바로(WebRTC) 주고받고, 이어지지 않으면 Firestore로 1.5초마다 전한다. 방 문서는 `cart/{코드}`이고 규칙은 플래너의 `firestore.rules`에 함께 있다.

## 실행과 시험

`시작.bat` 을 누르거나 `python -m http.server 8907` 로 연다. 빌드 과정은 없다.

- `node test/run.mjs [저장 지점] [씨앗] [main|alt]`: 봇이 끝까지 달려 본다
- `node test/seg.mjs [처음] [끝] [사람 씨앗, 0은 완벽] [횟수]`: 저장 지점 사이마다 걸린 시간과 죽은 횟수
- `node test/friends.mjs`: 두 사람이 부딪히고 올라타고 떨어뜨리는지
- `node test/plan.mjs`: 선로가 서로 겹치지 않는 굽이를 찾아 `js/routes.js`에 적는다
- `node test/derail.mjs`: 굽은 곳마다 흔들리고 탈선하는 속도를 잰다

| 파일 | 하는 일 |
|---|---|
| `js/path.js`, `js/course.js`, `js/routes.js` | 선로 뼈대와 코스 |
| `js/sim.js` | 카트, 장애물, 사람의 움직임 |
| `js/net.js`, `js/friends.js`, `js/party.js` | 방과 연결, 친구 카트, 방 화면 |
| `js/world.js`, `js/props.js`, `js/city.js`, `js/toy.js`, `js/deep.js`, `js/extra.js`, `js/land.js`, `js/steam.js` | 풍경: 소품, 뉴욕, 장난감 방, 바닷속, 신전과 우주와 결승, 깎인 산, 증기기관차 |
| `js/env.js`, `js/post.js`, `js/fx.js` | 하늘과 물, 그늘과 빛 번짐, 불꽃과 속도 꼬리 |
| `js/audio.js` | 소리 |

3D 표시는 [three.js](https://threejs.org) (MIT, `vendor/`)

## 소리

아래는 모두 [Freesound](https://freesound.org)의 CC0(퍼블릭 도메인) 실제 녹음을 잘라 썼다. 발소리와 단추 소리는 [Kenney](https://kenney.nl)의 CC0 묶음이다. 자르는 방법은 `sfx/build.py`.

| 쓰인 곳 | 녹음 | 올린 사람 |
|---|---|---|
| 레일 이음매 | [822567](https://freesound.org/s/822567/), [530358](https://freesound.org/s/530358/), [443328](https://freesound.org/s/443328/) | qubodup, danielpodlovics, effectator |
| 착지 | [562198](https://freesound.org/s/562198/), [125404](https://freesound.org/s/125404/) | gristi, jasonLON |
| 부딪힘 | [592388](https://freesound.org/s/592388/), [812743](https://freesound.org/s/812743/) | magnuswaker, AudioPapkin |
| 가속판 | [521377](https://freesound.org/s/521377/) | Jarusca |
| 스쳐 감 | [585257](https://freesound.org/s/585257/), [866046](https://freesound.org/s/866046/) | lesaucisson, TehFireySounder |
| 쿵 | [882289](https://freesound.org/s/882289/), [82027](https://freesound.org/s/82027/) | Qvantor, raubana |
| 떨어짐 | [497093](https://freesound.org/s/497093/) | v0idation |
| 비명 | [339309](https://freesound.org/s/339309/), [400183](https://freesound.org/s/400183/) | Kalibrk, tomattka |
| 환호 | [393402](https://freesound.org/s/393402/), [267248](https://freesound.org/s/267248/) | Stevedrums, BerlinGameScene |
| 구간 통과 | [397355](https://freesound.org/s/397355/) | plasterbrain |
| 완주 | [770801](https://freesound.org/s/770801/) | Arcorias |
| 구간 문 | [333695](https://freesound.org/s/333695/) | Khrinx |
| 프레스 | [812743](https://freesound.org/s/812743/) | AudioPapkin |
| 대포 | [482993](https://freesound.org/s/482993/) | V-ktor |
| 심지 | [237407](https://freesound.org/s/237407/) | squareal |
| 증기 | [234782](https://freesound.org/s/234782/) | wubitog |
| 물 | [442773](https://freesound.org/s/442773/) | qubodup |
| 뜀 | [751699](https://freesound.org/s/751699/) | el_boss |
| 튕김 | [540790](https://freesound.org/s/540790/) | magnuswaker |
| 웃음 | [570896](https://freesound.org/s/570896/), [215339](https://freesound.org/s/215339/) | makkaydani, Reitanna |
| 톡 | [850097](https://freesound.org/s/850097/) | lbrady240 |
| 깨묾 | [560743](https://freesound.org/s/560743/) | MarieCaron |
| 경적 | [588570](https://freesound.org/s/588570/) | Gimp_Revival |
| 레이저 | [136542](https://freesound.org/s/136542/) | JoelAudio |
| 종 | [611113](https://freesound.org/s/611113/) | 5ro4 |
| 폭죽 | [170583](https://freesound.org/s/170583/) | audiosmedia |
| 기차 경적 | [714562](https://freesound.org/s/714562/) | anderson91santos |
| 울림 | [162674](https://freesound.org/s/162674/) | blaukreuz |
| 무너짐 | [162674](https://freesound.org/s/162674/), [336023](https://freesound.org/s/336023/) | blaukreuz, adamgryu |
| 구르는 소리 | [793518](https://freesound.org/s/793518/) | MirandaER |
| 바람 | [638434](https://freesound.org/s/638434/) | The_Isot_is_Back |
| 미끄러짐 | [592379](https://freesound.org/s/592379/) | cribbler |
