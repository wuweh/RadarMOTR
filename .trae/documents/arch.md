
## 1. 架构设计
伴学闹钟智能体是一个纯前端应用，使用 React 构建，无需后端服务。

```mermaid
flowchart TD
  A[用户] -->|语音输入| B[Web Speech API]
  B -->|识别文本| C[命令解析器]
  C -->|设置/控制| D[状态管理]
  D -->|更新| E[UI组件]
  E -->|显示| A
  D -->|触发| F[闹钟音效]
  F -->|播放| A
```

## 2. 技术描述
- **前端**: React@18 + TypeScript + Tailwind CSS@3 + Vite
- **状态管理**: Zustand
- **语音识别**: Web Speech API (浏览器内置)
- **语音合成**: Web Speech API SpeechSynthesis
- **音效**: 原生 HTML5 Audio API
- **初始化工具**: vite-init

## 3. 路由定义
| 路由 | 用途 |
|------|------|
| / | 主页面，包含所有功能 |

## 4. 数据结构

### 4.1 状态管理 (Zustand Store)
```typescript
interface TimerState {
  isRunning: boolean;
  isAlarmRinging: boolean;
  isListening: boolean;
  remainingSeconds: number;
  totalSeconds: number;
  currentTask: string;
  recognizedText: string;
  
  // Actions
  startTimer: (minutes: number, task: string) => void;
  stopTimer: () => void;
  resetTimer: () => void;
  startAlarm: () => void;
  stopAlarm: () => void;
  startListening: () => void;
  stopListening: () => void;
  setRecognizedText: (text: string) => void;
  decrementTime: () => void;
}
```

## 5. 文件结构
```
/workspace/alarm-app/
├── src/
│   ├── components/
│   │   ├── VoiceButton.tsx       # 语音识别按钮
│   │   ├── TimerDisplay.tsx      # 倒计时显示
│   │   ├── TaskStatus.tsx        # 任务状态
│   │   ├── AlarmControl.tsx      # 闹钟控制
│   │   └── RecognizedText.tsx    # 识别文本显示
│   ├── hooks/
│   │   ├── useSpeechRecognition.ts  # 语音识别 Hook
│   │   ├── useSpeechSynthesis.ts   # 语音合成 Hook
│   │   └── useAlarmSound.ts        # 闹钟音效 Hook
│   ├── store/
│   │   └── useTimerStore.ts      # Zustand 状态管理
│   ├── utils/
│   │   └── commandParser.ts      # 命令解析器
│   ├── App.tsx                   # 主应用组件
│   ├── main.tsx                  # 入口文件
│   └── index.css                 # 样式文件
├── public/
│   └── alarm.mp3                 # 闹钟音效文件
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
└── tsconfig.json
```

## 6. 核心功能实现

### 6.1 语音识别
- 使用 Web Speech API 的 SpeechRecognition 接口
- 支持中文识别
- 实时反馈识别结果

### 6.2 命令解析
- 解析"开始计时，X分钟后提醒Y"格式
- 识别"停止"、"重来"、"知道了"等命令
- 容错处理，支持模糊匹配

### 6.3 倒计时
- 使用 setInterval 每秒更新
- 精确到秒
- 暂停/重置功能

### 6.4 闹钟音效
- 循环播放音效
- 持续响铃直到停止
- 使用 HTML5 Audio API

### 6.5 语音反馈
- 使用 SpeechSynthesis 提供语音反馈
- 确认命令已理解
- 提醒时语音播报
