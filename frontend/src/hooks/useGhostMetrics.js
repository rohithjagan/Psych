import { useState, useEffect, useRef, useCallback } from 'react';

const SESSION_KEY = 'sentient_ghost_metrics';

export const useGhostMetrics = () => {
  const [globalMetrics, setGlobalMetrics] = useState({});
  const currentQRef = useRef(null);
  const startTimeRef = useRef(Date.now());

  // ── Per-question init ───────────────────────────────────────────────────
  const initQuestion = (questionId) => {
    if (currentQRef.current) {
      const timeSpent = Date.now() - startTimeRef.current;
      setGlobalMetrics(prev => ({
        ...prev,
        [currentQRef.current]: {
          ...prev[currentQRef.current],
          time_spent_ms: (prev[currentQRef.current]?.time_spent_ms || 0) + timeSpent
        }
      }));
    }

    currentQRef.current = questionId;
    startTimeRef.current = Date.now();

    setGlobalMetrics(prev => ({
      ...prev,
      [questionId]: prev[questionId] || {
        focus_lost_count: 0,
        hover_thrashing: 0,
        time_spent_ms: 0,
        audio_breach_count: 0,
        audio_detected_words: [],   // NEW: words heard at each breach
        gaze_away_count: 0,
        multiple_face_count: 0,
        multiple_face_frames: [],   // NEW: proof frame data-URLs
        device_detected_objects: [],
        device_detected_frames: [],   // NEW: proof frames for devices
        network_offline_events: [],   // NEW: timestamps of offline events
        used_voice: false, // NEW: track voice dictation usage
      }
    }));
  };

  // ── Tab / fullscreen focus loss ────────────────────────────────────────
  useEffect(() => {
    const handleVisibility = () => {
      const isHidden = document.hidden;
      const exitedFullscreen = !document.fullscreenElement;
      if ((isHidden || exitedFullscreen) && currentQRef.current) {
        setGlobalMetrics(prev => ({
          ...prev,
          [currentQRef.current]: {
            ...prev[currentQRef.current],
            focus_lost_count: (prev[currentQRef.current]?.focus_lost_count || 0) + 1
          }
        }));
        console.warn(`🚨 FOCUS BREACH — Q: ${currentQRef.current}`);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleVisibility);
    document.addEventListener('fullscreenchange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleVisibility);
      document.removeEventListener('fullscreenchange', handleVisibility);
    };
  }, []);

  // ── Option hover thrashing ─────────────────────────────────────────────
  const recordHover = (optionId, isEntering) => {
    if (isEntering && currentQRef.current) {
      setGlobalMetrics(prev => ({
        ...prev,
        [currentQRef.current]: {
          ...prev[currentQRef.current],
          hover_thrashing: (prev[currentQRef.current]?.hover_thrashing || 0) + 1
        }
      }));
    }
  };

  // ── Audio: second speaker breach + detected words ──────────────────────
  const recordAudioBreach = useCallback((questionId, words = []) => {
    const qId = questionId || currentQRef.current;
    if (!qId) return;
    console.warn(`🎙️ AUDIO BREACH — Q: ${qId}${words.length ? ` | words: "${words.join(' ')}"` : ''}`);
    setGlobalMetrics(prev => {
      const existing = prev[qId]?.audio_detected_words || [];
      // Store each word individually so every token appears as its own badge
      const newWords = words.filter(Boolean);
      return {
        ...prev,
        [qId]: {
          ...prev[qId],
          audio_breach_count: (prev[qId]?.audio_breach_count || 0) + 1,
          audio_detected_words: newWords.length > 0 ? [...existing, ...newWords] : existing,
        }
      };
    });
  }, []);

  // ── Vision: gaze away ──────────────────────────────────────────────────
  const recordGazeAway = useCallback((questionId) => {
    const qId = questionId || currentQRef.current;
    if (!qId) return;
    setGlobalMetrics(prev => ({
      ...prev,
      [qId]: {
        ...prev[qId],
        gaze_away_count: (prev[qId]?.gaze_away_count || 0) + 1
      }
    }));
  }, []);

  // ── Vision: multiple faces + proof frame ──────────────────────────────
  const recordMultipleFace = useCallback((questionId, frameDataUrl = null) => {
    const qId = questionId || currentQRef.current;
    if (!qId) return;
    console.warn(`👥 MULTIPLE FACES — Q: ${qId}`);
    setGlobalMetrics(prev => {
      const frames = prev[qId]?.multiple_face_frames || [];
      // Keep at most 5 proof frames per session to avoid memory bloat
      const newFrames = frameDataUrl && frames.length < 5
        ? [...frames, frameDataUrl]
        : frames;
      return {
        ...prev,
        [qId]: {
          ...prev[qId],
          multiple_face_count: (prev[qId]?.multiple_face_count || 0) + 1,
          multiple_face_frames: newFrames,
        }
      };
    });
  }, []);

  // ── Vision: external device detected ──────────────────────────────────
  const recordDevice = useCallback((questionId, label, frameDataUrl = null) => {
    const qId = questionId || currentQRef.current;
    if (!qId) return;
    console.warn(`📱 DEVICE DETECTED (${label}) — Q: ${qId}`);
    setGlobalMetrics(prev => {
      const existing = prev[qId]?.device_detected_objects || [];
      const frames = prev[qId]?.device_detected_frames || [];

      const newObjects = existing.includes(label) ? existing : [...existing, label];
      const newFrames = frameDataUrl && frames.length < 5 ? [...frames, frameDataUrl] : frames;

      return {
        ...prev,
        [qId]: {
          ...prev[qId],
          device_detected_objects: newObjects,
          device_detected_frames: newFrames,
        }
      };
    });
  }, []);

  // ── Network: offline events ──────────────────────────────────────────
  const recordNetworkOffline = useCallback((questionId, timestamp) => {
    const qId = questionId || currentQRef.current;
    if (!qId) return;
    console.warn(`🌐 NETWORK OFFLINE — Q: ${qId} at ${timestamp}`);
    setGlobalMetrics(prev => ({
      ...prev,
      [qId]: {
        ...prev[qId],
        network_offline_events: [...(prev[qId]?.network_offline_events || []), timestamp]
      }
    }));
  }, []);

  const recordVoiceUsage = useCallback(() => {
    if (currentQRef.current) {
      setGlobalMetrics(prev => ({
        ...prev,
        [currentQRef.current]: {
          ...prev[currentQRef.current],
          used_voice: true
        }
      }));
    }
  }, []);

  // ── Finalize ───────────────────────────────────────────────────────────
  const finalizeMetrics = () => {
    if (currentQRef.current) {
      const timeSpent = Date.now() - startTimeRef.current;
      return {
        ...globalMetrics,
        [currentQRef.current]: {
          ...globalMetrics[currentQRef.current],
          time_spent_ms: (globalMetrics[currentQRef.current]?.time_spent_ms || 0) + timeSpent
        }
      };
    }
    return globalMetrics;
  };

  return {
    globalMetrics,
    initQuestion,
    recordHover,
    finalizeMetrics,
    recordAudioBreach,
    recordGazeAway,
    recordMultipleFace,
    recordDevice,
    recordNetworkOffline,
    recordVoiceUsage,
    currentQRef,
  };
};