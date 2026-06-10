## 1. 架构设计

### 1.1 系统总体架构

```mermaid
graph TB
    subgraph "前端 Client"
        A["React 应用"]
        B["Web Audio API<br/>PannerNode + HRTF"]
        C["RNNoise WASM<br/>AI降噪"]
        D["2D Canvas 房间视图"]
        E["WebRTC 音视频"]
        F["Whisper WASM<br/>实时转写"]
    end

    subgraph "信令与SFU层"
        G["Socket.io 信令服务"]
        H["Mediasoup SFU"]
        I["房间状态管理"]
    end

    subgraph "数据层"
        J["Redis<br/>房间状态缓存"]
        K["PostgreSQL<br/>会议元数据/转写"]
        L["文件存储<br/>录音文件"]
    end

    E -->|WebRTC| H
    A -->|Socket.io| G
    G -->|管理| H
    G -->|读写| J
    G -->|持久化| K
    G -->|存储| L
```

### 1.2 前端架构

```mermaid
graph TB
    subgraph "页面层"
        A["首页 HomePage"]
        B["会议室 RoomPage"]
        C["录音回放 PlaybackPage"]
    end

    subgraph "组件层"
        D["RoomView 2D房间视图"]
        E["VideoGrid 视频网格"]
        F["ControlBar 控制栏"]
        G["TranscriptPanel 转写面板"]
        H["AudioControls 音频控制"]
    end

    subgraph "业务Hook层"
        I["useWebRTC WebRTC管理"]
        J["useSpatialAudio 空间音频"]
        K["useRNNoise AI降噪"]
        L["useTranscription 实时转写"]
        M["useRoomPosition 位置管理"]
    end

    subgraph "状态层"
        N["Zustand Store"]
    end

    A --> N
    B --> D
    B --> E
    B --> F
    B --> G
    B --> H
    D --> M
    E --> I
    I --> J
    J --> K
    G --> L
```

## 2. 技术栈说明

### 2.1 前端技术

| 技术 | 版本 | 用途 |
|------|------|------|
| React | 18.x | UI框架 |
| TypeScript | 5.x | 类型安全 |
| Vite | 5.x | 构建工具 |
| TailwindCSS | 3.x | 样式框架 |
| Zustand | 4.x | 状态管理 |
| React Router | 6.x | 路由管理 |
| Socket.io Client | 4.x | 实时通信 |
| Lucide React | latest | 图标库 |

### 2.2 后端技术

| 技术 | 版本 | 用途 |
|------|------|------|
| Node.js | 20.x | 运行时环境 |
| Express | 4.x | Web框架 |
| TypeScript | 5.x | 类型安全 |
| Socket.io | 4.x | 实时信令 |
| Mediasoup | 3.x | WebRTC SFU |
| ioredis | 5.x | Redis客户端 |
| pg | 8.x | PostgreSQL客户端 |
| Prisma | 5.x | ORM框架 |

### 2.3 音频处理技术

| 技术 | 用途 |
|------|------|
| Web Audio API | 浏览器音频处理 |
| PannerNode | 3D音频空间定位 |
| HRTF (ConvolverNode) | 头部相关传输函数模拟 |
| RNNoise WASM | AI降噪 |
| MediaRecorder API | 录音功能 |

### 2.4 语音转写

| 技术 | 用途 |
|------|------|
| Whisper.cpp WASM | 浏览器端语音转写（备选方案） |
| Whisper API (后端) | 服务端语音转写（主方案） |

## 3. 路由定义

| 路由 | 页面 | 用途 |
|------|------|------|
| / | 首页 | 创建/加入会议室 |
| /room/:roomId | 会议室页面 | 虚拟会议主界面 |
| /recordings | 录音列表 | 历史会议录音列表 |
| /recordings/:id | 录音回放 | 录音播放和转写查看 |

## 4. API 和 Socket 事件定义

### 4.1 REST API

| 方法 | 路径 | 用途 |
|------|------|------|
| GET | /api/rooms | 获取房间列表 |
| POST | /api/rooms | 创建房间 |
| GET | /api/recordings | 获取录音列表 |
| GET | /api/recordings/:id | 获取录音详情 |
| GET | /api/recordings/:id/audio | 获取录音音频文件 |

### 4.2 Socket.io 事件

| 事件名 | 方向 | 用途 |
|--------|------|------|
| createRoom | Client → Server | 创建房间 |
| joinRoom | Client → Server | 加入房间 |
| leaveRoom | Client → Server | 离开房间 |
| roomState | Server → Client | 房间状态更新 |
| participantJoined | Server → Client | 新参与者加入 |
| participantLeft | Server → Client | 参与者离开 |
| updatePosition | Client → Server | 更新位置 |
| positionUpdated | Server → Client | 位置同步 |
| startRecording | Client → Server | 开始录制 |
| stopRecording | Client → Server | 停止录制 |
| transcriptChunk | Server → Client | 转写文本片段 |

### 4.3 Mediasoup 信令事件

| 事件名 | 方向 | 用途 |
|--------|------|------|
| getRouterRtpCapabilities | Client → Server | 获取Router RTP能力 |
| createWebRtcTransport | Client → Server | 创建WebRTC传输 |
| connectWebRtcTransport | Client → Server | 连接WebRTC传输 |
| produce | Client → Server | 生产音视频流 |
| consume | Client → Server | 消费音视频流 |

## 5. 服务器架构

```mermaid
graph TB
    subgraph "应用层"
        A["Express App"]
        B["Socket.io Server"]
    end

    subgraph "服务层"
        C["RoomService 房间服务"]
        D["SignalingService 信令服务"]
        E["MediasoupService SFU服务"]
        F["RecordingService 录制服务"]
        G["TranscriptionService 转写服务"]
    end

    subgraph "数据层"
        H["Redis Room Cache"]
        I["Prisma ORM"]
        J["PostgreSQL"]
    end

    A --> C
    B --> C
    C --> D
    C --> E
    C --> F
    C --> G
    C --> H
    C --> I
    I --> J
```

## 6. 数据模型

### 6.1 ER图

```mermaid
erDiagram
    ROOM {
        uuid id PK
        string name
        string host_name
        datetime created_at
        boolean is_active
    }

    PARTICIPANT {
        uuid id PK
        uuid room_id FK
        string name
        float position_x
        float position_y
        boolean is_online
        datetime joined_at
        datetime left_at
    }

    RECORDING {
        uuid id PK
        uuid room_id FK
        string title
        string audio_url
        integer duration
        datetime started_at
        datetime ended_at
    }

    TRANSCRIPT_SEGMENT {
        uuid id PK
        uuid recording_id FK
        string speaker_name
        string text
        float start_time
        float end_time
        integer speaker_id
    }

    ROOM ||--o{ PARTICIPANT : has
    ROOM ||--o{ RECORDING : has
    RECORDING ||--o{ TRANSCRIPT_SEGMENT : has
```

### 6.2 Prisma Schema

```prisma
model Room {
  id          String       @id @default(uuid())
  name        String
  hostName    String
  isActive    Boolean      @default(true)
  createdAt   DateTime     @default(now())
  participants Participant[]
  recordings   Recording[]

  @@map("rooms")
}

model Participant {
  id          String  @id @default(uuid())
  roomId      String
  name        String
  positionX   Float   @default(0)
  positionY   Float   @default(0)
  isOnline    Boolean @default(true)
  joinedAt    DateTime @default(now())
  leftAt      DateTime?

  room Room @relation(fields: [roomId], references: [id])

  @@map("participants")
}

model Recording {
  id        String             @id @default(uuid())
  roomId    String
  title     String
  audioUrl  String
  duration  Int
  startedAt DateTime
  endedAt   DateTime?
  segments  TranscriptSegment[]

  room Room @relation(fields: [roomId], references: [id])

  @@map("recordings")
}

model TranscriptSegment {
  id          String   @id @default(uuid())
  recordingId String
  speakerName String
  text        String
  startTime   Float
  endTime     Float
  speakerId   Int

  recording Recording @relation(fields: [recordingId], references: [id])

  @@index([recordingId])
  @@map("transcript_segments")
}
```

## 7. 关键技术实现方案

### 7.1 空间音频实现

- 使用 Web Audio API 的 PannerNode 进行 3D 空间定位
- 使用 HRTF 脉冲响应 + ConvolverNode 模拟人耳听觉
- 根据2D俯视图位置计算3D空间坐标（z轴固定）
- 距离衰减模型：使用 PannerNode 的 distanceModel 为 'inverse'
- 位置更新时实时更新 PannerNode 的 positionX/Y/Z

### 7.2 AI降噪实现

- 使用 RNNoise 的 WASM 版本在浏览器端实时处理
- 通过 AudioWorklet 或 ScriptProcessor 处理音频流
- 降噪前后音频可切换对比

### 7.3 实时转写实现

- 前端使用 MediaRecorder 录制音频片段
- 定时发送到后端 Whisper API 进行识别
- 后端返回带说话人信息的转写文本
- 通过 Socket.io 实时推送给所有参会者

### 7.4 Mediasoup SFU

- 每个房间创建一个 mediasoup Router
- 每个参与者创建发送和接收 Transport
- 使用 RTP 能力协商
- 支持 Simulcast 视频分层

## 8. 项目结构

### 8.1 前端目录结构

```
src/
├── components/
│   ├── room/
│   │   ├── RoomView.tsx       # 2D房间俯视图
│   │   ├── ParticipantDot.tsx # 参会者圆点
│   │   ├── VideoGrid.tsx      # 视频网格
│   │   └── VideoTile.tsx      # 视频窗口
│   ├── control/
│   │   ├── ControlBar.tsx     # 底部控制栏
│   │   ├── MicButton.tsx      # 麦克风按钮
│   │   ├── CameraButton.tsx   # 摄像头按钮
│   │   └── RecordButton.tsx   # 录制按钮
│   ├── transcript/
│   │   ├── TranscriptPanel.tsx  # 转写面板
│   │   └── TranscriptItem.tsx   # 转写条目
│   └── common/
│       └── Button.tsx
├── pages/
│   ├── HomePage.tsx
│   ├── RoomPage.tsx
│   └── PlaybackPage.tsx
├── hooks/
│   ├── useWebRTC.ts
│   ├── useSpatialAudio.ts
│   ├── useRNNoise.ts
│   ├── useTranscription.ts
│   └── useRoomPosition.ts
├── store/
│   └── useRoomStore.ts
├── utils/
│   ├── audio/
│   │   ├── SpatialAudioManager.ts
│   │   └── RNNoiseProcessor.ts
│   └── webrtc/
│       └── mediasoupClient.ts
├── types/
│   └── index.ts
└── App.tsx
```

### 8.2 后端目录结构

```
api/
├── src/
│   ├── server.ts              # 入口文件
│   ├── app.ts                 # Express应用
│   ├── socket/
│   │   ├── index.ts           # Socket.io初始化
│   │   └── handlers/
│   │       ├── roomHandler.ts
│   │       └── signalingHandler.ts
│   ├── services/
│   │   ├── RoomService.ts
│   │   ├── MediasoupService.ts
│   │   ├── RecordingService.ts
│   │   └── TranscriptionService.ts
│   ├── models/
│   │   └── prisma.ts
│   ├── routes/
│   │   ├── rooms.ts
│   │   └── recordings.ts
│   └── types/
│       └── index.ts
└── prisma/
    ├── schema.prisma
    └── migrations/
```
