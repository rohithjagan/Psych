import React, { useState, useEffect, useRef, useCallback } from 'react';
import screenfull from 'screenfull';
import QuestionCard from './QuestionCard';
import AudioProctor from './AudioProctor';
import VisionProctor from './VisionProctor';
import NetworkWarning from './NetworkWarning';
import { useNetworkMonitor } from '../hooks/useNetworkMonitor';
import { useGhostMetrics } from '../hooks/useGhostMetrics';
import { api } from '../services/api';
import { Send, ShieldCheck, AlertTriangle, ChevronRight } from 'lucide-react';
import logo from '../assets/logo.jpg';

const LIVE_KEY = 'sentient_live_test';

function loadLive() {
  try { return JSON.parse(sessionStorage.getItem(LIVE_KEY)); }
  catch { return null; }
}
function saveLive(data) {
  try { sessionStorage.setItem(LIVE_KEY, JSON.stringify(data)); }
  catch { }
}
function clearLive() { sessionStorage.removeItem(LIVE_KEY); }

const LiveTest = ({ sessionId, firstQuestion, onComplete }) => {
  const saved = loadLive();

  const [questions, setQuestions] = useState([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(15 * 60);
  const [submitting, setSubmitting] = useState(false);
  const isFinishedRef = useRef(false);
  
  const restoredRef = useRef(!!saved);
  
  // Full-Screen Strike State
  const [fsStrikes, setFsStrikes] = useState(0);
  const [showFsWarning, setShowFsWarning] = useState(false);

  const {
    globalMetrics, initQuestion, recordHover, finalizeMetrics,
    recordAudioBreach, recordGazeAway, recordMultipleFace, recordDevice, recordNetworkOffline,
    recordVoiceUsage, currentQRef,
  } = useGhostMetrics();

  const { level } = useNetworkMonitor();

  // Load and initialize session
  useEffect(() => {
    if (restoredRef.current && saved) {
      setQuestions(saved.questions || [firstQuestion]);
      setCurrentQIndex(saved.currentQIndex || 0);
      setAnswers(saved.answers || {});
      setTimeLeft(saved.timeLeft || 15 * 60);
      initQuestion(saved.questions?.[saved.currentQIndex]?.id);
    } else {
      setQuestions([firstQuestion]);
      setCurrentQIndex(0);
      setAnswers({});
      setTimeLeft(15 * 60);
      initQuestion(firstQuestion?.id);
    }
  }, []);

  // Save progress
  useEffect(() => {
    if (questions.length === 0) return;
    saveLive({ questions, currentQIndex, answers, timeLeft });
  }, [currentQIndex, answers, timeLeft, questions]);

  // Network offline tracker
  useEffect(() => {
    if (level === 0) {
      const timestamp = new Date().toISOString();
      recordNetworkOffline(currentQRef.current, timestamp);
      api.logProctorEvent(sessionId, "WINDOW_BLUR", timestamp, { type: "network_offline" })
        .catch(err => console.error("Proctor log error:", err));
    }
  }, [level, sessionId, recordNetworkOffline, currentQRef]);

  // Full-Screen Exit Tracker
  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        setFsStrikes(s => s + 1);
        const timestamp = new Date().toISOString();
        api.logProctorEvent(sessionId, "TAB_SWITCH", timestamp, { breach: "fullscreen_exit" })
          .catch(err => console.error("Proctor log error:", err));
      }
    };
    
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, [sessionId]);

  // Strike Enforcer
  useEffect(() => {
    if (fsStrikes === 1) {
      setShowFsWarning(true);
    } else if (fsStrikes >= 2) {
      handleFinish(); // Terminate test on 2nd strike
    }
  }, [fsStrikes]);

  // Master Timer
  useEffect(() => {
    if (questions.length === 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(timer); handleFinish(); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [questions.length]);

  const handleAudioBreach = useCallback((word, snippet) => {
    if (isFinishedRef.current) return;
    const proof = [word, snippet].filter(Boolean);
    recordAudioBreach(currentQRef.current, proof);
    const timestamp = new Date().toISOString();
    api.logProctorEvent(sessionId, "BACKGROUND_SPEECH", timestamp, { words: proof })
      .catch(() => {});
  }, [sessionId, recordAudioBreach, currentQRef]);

  const handleGazeAway = useCallback(() => {
    if (isFinishedRef.current) return;
    const qId = currentQRef.current;
    recordGazeAway(qId);
    const timestamp = new Date().toISOString();
    api.logProctorEvent(sessionId, "LOOK_AWAY", timestamp, { info: "iris_deviation" })
      .catch(() => {});
  }, [sessionId, recordGazeAway, currentQRef]);

  const handleMultipleFaces = useCallback((frameDataUrl) => {
    if (isFinishedRef.current) return;
    recordMultipleFace(currentQRef.current, frameDataUrl);
    const timestamp = new Date().toISOString();
    api.logProctorEvent(sessionId, "MULTI_FACE", timestamp, { frame: frameDataUrl })
      .catch(() => {});
  }, [sessionId, recordMultipleFace, currentQRef]);

  const handleDevice = useCallback((label, frameDataUrl) => {
    if (isFinishedRef.current) return;
    recordDevice(currentQRef.current, label, frameDataUrl);
    const timestamp = new Date().toISOString();
    const eventName = label.toLowerCase().includes("phone") ? "PHONE_DETECTED" : "BOOK_DETECTED";
    api.logProctorEvent(sessionId, eventName, timestamp, { frame: frameDataUrl, label })
      .catch(() => {});
  }, [sessionId, recordDevice, currentQRef]);

  const handleFinish = async () => {
    if (isFinishedRef.current) return; // Prevent double-fire
    isFinishedRef.current = true;
    try {
      setSubmitting(true);
      await api.endSession(sessionId);
      clearLive();
      onComplete(sessionId);
    } catch (err) {
      isFinishedRef.current = false; // Allow retry on failure
      console.error("Failed to end session:", err);
      alert("Failed to submit assessment: " + err.message);
      setSubmitting(false);
    }
  };

  const currentQuestion = questions[currentQIndex];

  const handleAnswerUpdate = (answerData) => {
    if (!currentQuestion) return;
    const qId = currentQuestion.id;
    setAnswers(prev => ({ ...prev, [qId]: answerData }));
  };

  const handleNext = async () => {
    if (!currentQuestion) return;
    const answer = answers[currentQuestion.id];
    if (!answer || !answer.selectedOption) {
      return;
    }

    setSubmitting(true);
    try {
      // timeTaken calculation
      const timeTaken = 10000; // standard simulated answer time
      const interactionData = {
        hoverCount: globalMetrics?.questionHovers?.[currentQuestion.id] || 0,
        voiceUsed: globalMetrics?.voiceUsage?.[currentQuestion.id] || false,
      };

      // 1. Submit answer
      await api.submitResponse(
        sessionId,
        currentQuestion.id,
        answer.selectedOption,
        timeTaken,
        interactionData
      );

      // 2. Load next or finish
      if (currentQIndex < 29) {
        const nextRes = await api.getNextQuestion(sessionId);
        const nextQ = nextRes.question;

        // Map Category fields for requires_logic dynamically
        nextQ.requires_logic = ["Decision Making", "Financial Decisions", "Time Management", "Ethics"].includes(nextQ.category);

        // Update list
        setQuestions(prev => {
          const clone = [...prev];
          clone[currentQIndex + 1] = nextQ;
          return clone;
        });
        setCurrentQIndex(currentQIndex + 1);
        initQuestion(nextQ.id);
      } else {
        // Submit
        await handleFinish();
      }
    } catch (err) {
      console.error("Failed to save response:", err);
      alert("Failed to submit response: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const getGridColor = (idx) => {
    if (idx < currentQIndex) return 'bg-emerald-500 text-white border-emerald-600';
    if (idx === currentQIndex) return 'bg-blue-500 text-white border-blue-600 ring-2 ring-blue-400 ring-offset-2';
    return 'bg-slate-200 text-slate-500 border-slate-300';
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
  const timerColor = timeLeft < 300 ? 'text-rose-600' : 'text-slate-800';

  if (!currentQuestion) return <div className="p-10 text-center">Loading Assessment...</div>;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans relative">
      <AudioProctor onBreach={handleAudioBreach} />
      <VisionProctor
        onGazeAway={handleGazeAway}
        onMultipleFaces={handleMultipleFaces}
        onDeviceDetected={handleDevice}
      />
      <NetworkWarning />

      {/* Full-Screen Warning Modal */}
      {showFsWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
          <div className="bg-white p-8 rounded-2xl max-w-md w-full shadow-2xl border border-rose-200 text-center animate-in fade-in zoom-in duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={32} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Environment Breach</h2>
            <p className="text-slate-600 mb-6 text-sm leading-relaxed">
              You have exited the secure full-screen environment. This is your <strong>first and final warning</strong>. Exiting again will automatically terminate and submit your assessment.
            </p>
            <button
              onClick={() => {
                setShowFsWarning(false);
                if (screenfull.isEnabled) screenfull.request();
              }}
              className="w-full flex items-center justify-center gap-2 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors"
            >
              Acknowledge & Return
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b border-slate-200 p-4 sticky top-0 z-10 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Logo" className="w-8 h-8 object-contain rounded-lg border border-slate-200" />
          <div className="text-xl font-bold text-slate-800">AdaptAssess<span className="text-blue-600">.AI</span></div>
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-slate-800 text-white rounded-full text-xs font-bold">
            <ShieldCheck size={11} /> PROCTORED
          </div>
          {restoredRef.current && <span className="text-xs bg-blue-100 text-blue-700 font-bold px-2 py-0.5 rounded">↩ Session Restored</span>}
        </div>

        {/* 30 Step progress bar */}
        <div className="flex gap-1 overflow-x-auto max-w-2xl px-2 scrollbar-hide">
          {Array.from({ length: 30 }).map((_, idx) => (
            <button
              key={idx}
              disabled
              className={`min-w-8 h-8 flex items-center justify-center rounded text-xs font-bold border transition-colors ${getGridColor(idx)}`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
        <div className={`font-mono text-xl font-bold bg-slate-100 px-4 py-2 rounded ${timerColor}`}>{formatTime(timeLeft)}</div>
      </div>

      <div className="flex-1 max-w-4xl mx-auto w-full p-6 mt-4">
        <QuestionCard
          question={currentQuestion}
          currentAnswer={answers[currentQuestion.id]}
          onAnswer={handleAnswerUpdate}
          ghostHandler={recordHover}
          recordVoice={recordVoiceUsage}
        />
        <div className="mt-8 flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-slate-400 text-xs font-semibold">
            Progress: Question {currentQIndex + 1} of 30
          </div>
          {currentQIndex === 29 ? (
            <button
              disabled={submitting || !answers[currentQuestion.id]?.selectedOption}
              onClick={handleNext}
              className="flex items-center gap-2 px-8 py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded shadow-md disabled:bg-slate-400 disabled:cursor-not-allowed transition-all active:scale-95"
            >
              {submitting ? 'Submitting...' : 'Submit Assessment'} <Send size={18} />
            </button>
          ) : (
            <button
              disabled={submitting || !answers[currentQuestion.id]?.selectedOption}
              onClick={handleNext}
              className="flex items-center gap-2 px-8 py-3 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded disabled:bg-slate-400 disabled:cursor-not-allowed transition-all active:scale-95"
            >
              {submitting ? 'Loading...' : 'Next'} <ChevronRight size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
export default LiveTest;