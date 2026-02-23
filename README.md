# AI 캐릭터 영상통화 PoC

2D 애니 캐릭터와 실시간 영상통화. Hedra Realtime Avatar + OpenAI Realtime + LiveKit.

## 필요한 것

- Python 3.12 (`brew install python@3.12`)
- ffmpeg (`brew install ffmpeg`)
- Node.js 18+

## 세팅

### 1. 백엔드

```bash
cd backend
python3.12 -m venv venv
source venv/bin/activate
pip install --only-binary=:all: av
pip install -r requirements.txt
```

`.env.local` 파일 생성:

```
LIVEKIT_URL=wss://proto-f4mh341z.livekit.cloud
LIVEKIT_API_KEY=<키 받기>
LIVEKIT_API_SECRET=<키 받기>
HEDRA_API_KEY=<키 받기>
OPENAI_API_KEY=<키 받기>
```

### 2. 프론트엔드

```bash
cd frontend
npm install
```

`.env.local` 파일 생성:

```
LIVEKIT_URL=wss://proto-f4mh341z.livekit.cloud
LIVEKIT_API_KEY=<키 받기>
LIVEKIT_API_SECRET=<키 받기>
```

## 실행

터미널 2개 열기:

```bash
# 터미널 1: 백엔드
cd backend
source venv/bin/activate
python agent_worker.py dev

# 터미널 2: 프론트엔드
cd frontend
npm run dev
```

http://localhost:3000 접속 → 수신 화면 → 수락 → 영상통화 시작

## 캐릭터 이미지

`backend/assets/img_reference_face.jpg`에 캐릭터 얼굴 클로즈업 이미지를 넣으면 됨.
전신 이미지는 Hedra가 얼굴 감지를 못하므로 **상반신 이상 크롭 필수**.

## 비용

~$0.11/분 (Hedra $0.05 + OpenAI Realtime $0.06). 테스트할 때 주의.
