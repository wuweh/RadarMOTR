
import { useEffect, useRef } from 'react';
import { Mic } from 'lucide-react';
import { create } from 'zustand';
import './index.css';

interface TimerState {
  isRunning: boolean;
  isAlarmRinging: boolean;
  isListening: boolean;
  remainingSeconds: number;
  totalSeconds: number;
  currentTask: string;
  recognizedText: string;
  startTimer: (minutes: number, task: string) => void;
  resetTimer: () => void;
  startAlarm: () => void;
  stopAlarm: () => void;
  startListening: () => void;
  stopListening: () => void;
  setRecognizedText: (text: string) => void;
  decrementTime: () => void;
}

const useTimerStore = create<TimerState>((set) => ({
  isRunning: false,
  isAlarmRinging: false,
  isListening: false,
  remainingSeconds: 0,
  totalSeconds: 0,
  currentTask: '',
  recognizedText: '',
  startTimer: (minutes: number, task: string) => set({
    isRunning: true,
    isAlarmRinging: false,
    remainingSeconds: minutes * 60,
    totalSeconds: minutes * 60,
    currentTask: task,
  }),
  resetTimer: () => set({
    isRunning: false,
    isAlarmRinging: false,
    remainingSeconds: 0,
    totalSeconds: 0,
    currentTask: '',
  }),
  startAlarm: () => set({
    isRunning: false,
    isAlarmRinging: true,
  }),
  stopAlarm: () => set({ isAlarmRinging: false }),
  startListening: () => set({ isListening: true }),
  stopListening: () => set({ isListening: false }),
  setRecognizedText: (text: string) => set({ recognizedText: text }),
  decrementTime: () => set((state) => ({
    remainingSeconds: Math.max(0, state.remainingSeconds - 1),
  })),
}));

const parseCommand = (text: string) => {
  const cleanedText = text.toLowerCase().trim();
  
  if (cleanedText.includes('知道了') || cleanedText.includes('停止') || cleanedText.includes('ok')) {
    return { type: 'stop_alarm' };
  }
  if (cleanedText.includes('重来') || cleanedText.includes('重置')) {
    return { type: 'reset_timer' };
  }
  const minutesMatch = cleanedText.match(/(\d+)\s*分钟/);
  if (minutesMatch) {
    const minutes = parseInt(minutesMatch[1], 10);
    let task = '休息';
    const taskMatch = cleanedText.match(/提醒(.+?)(?:$|，|。|？|！)/);
    if (taskMatch && taskMatch[1]) {
      task = taskMatch[1].trim();
    }
    if (minutes > 0) {
      return { type: 'start_timer', minutes, task: task || '提醒' };
    }
  }
  return { type: 'unknown' };
};

function App() {
  const {
    isRunning, remainingSeconds, decrementTime, startAlarm,
    isAlarmRinging, currentTask, isListening,
    startTimer, resetTimer, stopAlarm,
    startListening, stopListening, setRecognizedText,
    totalSeconds, recognizedText,
  } = useTimerStore();
  
  const audioContextRef = useRef<any>(null);
  const intervalRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      window.speechSynthesis.speak(utterance);
    }
  };

  const startAlarmSound = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const audioContext = audioContextRef.current;
    if (audioContext && audioContext.state === 'suspended') {
      audioContext.resume();
    }

    const playBeep = () => {
      if (!audioContext) return;
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    };
    playBeep();
    intervalRef.current = window.setInterval(playBeep, 500);
  };

  const stopAlarmSound = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'zh-CN';
      recognition.onstart = () => startListening();
      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setRecognizedText(transcript);
        if (event.results[event.results.length - 1].isFinal) {
          const command = parseCommand(transcript);
          if (command.type === 'start_timer' && command.minutes && command.task) {
            startTimer(command.minutes, command.task);
            speak(`好的，${command.minutes}分钟后提醒你${command.task}`);
          } else if (command.type === 'reset_timer') {
            resetTimer();
            speak('已重置');
          } else if (command.type === 'stop_alarm' && isAlarmRinging) {
            stopAlarm();
            speak('好的');
          }
        }
      };
      recognition.onerror = () => stopListening();
      recognition.onend = () => stopListening();
      recognitionRef.current = recognition;
    }
  }, [startListening, stopListening, setRecognizedText, startTimer, resetTimer, stopAlarm, speak, isAlarmRinging]);

  const startRecognition = () => {
    if (recognitionRef.current && !isListening) {
      try { recognitionRef.current.start(); } catch (e) { console.error('Failed to start speech recognition:', e); }
    }
  };

  useEffect(() => {
    let interval: any = null;
    if (isRunning && remainingSeconds > 0) {
      interval = window.setInterval(() => decrementTime(), 1000);
    } else if (isRunning && remainingSeconds === 0) {
      startAlarm();
    }
    return () => interval && clearInterval(interval);
  }, [isRunning, remainingSeconds, decrementTime, startAlarm]);

  useEffect(() => {
    if (isAlarmRinging) {
      startAlarmSound();
      currentTask ? speak(`时间到了，该${currentTask}了！`) : speak('时间到了！');
    } else {
      stopAlarmSound();
    }
  }, [isAlarmRinging, speak, currentTask]);

  useEffect(() => {
    return () => {
      stopAlarmSound();
      if (audioContextRef.current && audioContextRef.current.close) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const progress = totalSeconds > 0 ? (1 - remainingSeconds / totalSeconds) * 100 : 0;
  const formatTime = (num: number) => num.toString().padStart(2, '0');

  const getStatusCardClass = () => {
    if (isAlarmRinging) return 'status-card alarm';
    if (!currentTask) return 'status-card idle';
    return 'status-card task';
  };

  const getRecognizedTextClass = () => {
    if (isListening) return 'recognized-text listening';
    return 'recognized-text result';
  };

  const getButtonClass = () => {
    if (isAlarmRinging) return 'main-button alarm';
    if (isListening) return 'main-button listening';
    return 'main-button mic';
  };

  return (
    <div className="app-container">
      <div className="app-wrapper">
        <div className="header">
          <h1>伴学闹钟</h1>
          <p>点击麦克风，告诉我你想计时多久</p>
        </div>
        
        <div className="card">
          
          <div className={getStatusCardClass()}>
            {isAlarmRinging ? (
              <span>时间到了！</span>
            ) : !currentTask ? (
              <span>点击麦克风开始说话</span>
            ) : (
              <span>{currentTask}</span>
            )}
          </div>
          
          <div className="timer-container">
            <div className="timer-wrapper">
              <svg className="timer-svg" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                <circle
                  cx="50" cy="50" r="45" fill="none"
                  stroke={isAlarmRinging ? "#ef4444" : "#2563eb"}
                  strokeWidth="8" strokeLinecap="round"
                  strokeDasharray="283" strokeDashoffset={283 - (progress / 100) * 283}
                  style={{ transition: 'all 1s' }}
                />
              </svg>
              <div className="timer-text">
                <span>{formatTime(minutes)}:{formatTime(seconds)}</span>
              </div>
            </div>
          </div>
          
          {(isListening || recognizedText) ? (
            <div className={getRecognizedTextClass()}>
              <p>
                {isListening && !recognizedText ? '正在听...' : ''}
                {recognizedText ? `"${recognizedText}"` : ''}
              </p>
            </div>
          ) : null}
          
          <div className="button-container">
            {isAlarmRinging ? (
              <button onClick={() => stopAlarm()} className={getButtonClass()}>
                <span className="button-text">知道了</span>
              </button>
            ) : (
              <button onClick={startRecognition} disabled={isListening} className={getButtonClass()}>
                <Mic size={64} color="white" />
              </button>
            )}
          </div>
        </div>
        
        <div className="examples">
          <p>示例：</p>
          <p>"开始计时，20分钟后提醒休息"</p>
          <p>"10分钟后提醒写作业"</p>
          <p>"重来" - 重置计时</p>
          <p>"知道了" - 停止闹钟</p>
        </div>
      </div>
    </div>
  );
}

export default App;

