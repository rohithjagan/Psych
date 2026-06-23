// src/hooks/useDeepgramVoice.js
// Optimized Deepgram Nova-2 Integration using MediaRecorder (WebM/Opus) and Official SDK.
// This is significantly more cloud-efficient (lower bandwidth) than raw PCM.

import { useEffect, useRef, useState, useCallback } from 'react';
import { createClient, LiveTranscriptionEvents } from '@deepgram/sdk';

// ─── Single-word boosts passed to Deepgram `keywords` ──────────────────
const KEYWORD_BOOSTS = [
  'siri:3', 'alexa:3', 'google:2', 'gpt:3', 'chatgpt:3',
  'assistant:2', 'jarvis:2', 'cortana:2', 'bixby:2', 'okay:1',
  'explain:1', 'solve:2', 'search:1', 'debug:2', 'output:1',
  'formula:1', 'definition:1', 'function:1', 'loop:1',
  'array:1', 'syntax:1', 'error:1', 'option:1',
];

// ─── Multi-word phrase triggers (matched locally) ─────────────────────
const TRIGGER_PHRASES = [
  // 1. Activation & Command Cues
  'hey siri', 'hey google', 'okay google', 'hey alexa', 'hey jarvis', 'hey assistant',
  'search for', 'what is the', 'give me the answer', 'tell me', 'explain to me', 'solve this',
  
  // 2. Bot-Artifacts
  "i'm sorry i can't", 'as an ai model', 'according to my database',
  
  // 3. Assistance-Seeking Cues (Accomplice/Ghost-coder)
  'read that again', "what's next", 'show me', 'can you see', 'is it a or b',
  'is that right', 'check this', 'does this look correct', 'run the code',
  'question number', 'ghost coder',
  
  // 4. Academic & Generic Exam Terms
  'open book', 'example for', 'definition of',
];

const TRIGGER_WORDS = new Set([
  'siri', 'alexa', 'google', 'gpt', 'chatgpt', 'assistant', 'jarvis', 'cortana', 'bixby',
  'explain', 'solve', 'search', 'debug', 'output', 'error', 'formula', 'definition',
  'example', 'question', 'option', 'function', 'loop', 'array', 'syntax', 'wait',
]);

const BREACH_DEBOUNCE_MS  = 5000;
const RECONNECT_DELAYS_MS = [2000, 4000, 8000, 16000];

export const useDeepgramVoice = ({ onKeywordDetected, enabled = true }) => {
  const [isListening,      setIsListening]      = useState(false);
  const [breachCount,      setBreachCount]       = useState(0);
  const [permissionDenied, setPermissionDenied]  = useState(false);
  const [connectionError,  setConnectionError]   = useState(false);

  const dgRef           = useRef(null);
  const connectionRef   = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef       = useRef(null);
  const lastBreachRef   = useRef({});
  const retryCountRef   = useRef(0);
  const retryTimerRef   = useRef(null);
  const cancelledRef    = useRef(false);
  const cbRef           = useRef(onKeywordDetected);

  useEffect(() => { cbRef.current = onKeywordDetected; }, [onKeywordDetected]);

  const checkTranscript = useCallback((transcript) => {
    if (!transcript) return;
    const lower = transcript.toLowerCase().trim();

    let hit = TRIGGER_PHRASES.find(p => lower.includes(p));
    if (!hit) {
      for (const tok of lower.split(/\s+/)) {
        const w = tok.replace(/[^a-z]/g, '');
        if (TRIGGER_WORDS.has(w)) { hit = w; break; }
      }
    }
    if (!hit) return;

    const now = Date.now();
    if (lastBreachRef.current[hit] && now - lastBreachRef.current[hit] < BREACH_DEBOUNCE_MS) return;
    lastBreachRef.current[hit] = now;

    console.warn(`🚨 VOICE BREACH — "${hit}" | "${transcript}"`);
    setBreachCount(c => c + 1);
    if (cbRef.current) cbRef.current(hit, transcript);
  }, []);

  const cleanup = useCallback(() => {
    clearTimeout(retryTimerRef.current);
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
    if (connectionRef.current) {
      connectionRef.current.finish();
      connectionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  const connectToDeepgram = useCallback(async (stream, apiKey) => {
    if (cancelledRef.current) return;

    try {
      const deepgram = createClient(apiKey);
      dgRef.current = deepgram;

      const connection = deepgram.listen.live({
        model: 'nova-2',
        language: 'en',
        smart_format: true,
        punctuate: true,
        interim_results: false,
        keywords: KEYWORD_BOOSTS,
      });

      connectionRef.current = connection;

      connection.on(LiveTranscriptionEvents.Open, () => {
        if (cancelledRef.current) { connection.finish(); return; }
        retryCountRef.current = 0;
        setConnectionError(false);
        setIsListening(true);
        console.log('🎙️ Deepgram Nova-2: Official SDK Connected (MediaRecorder Optimized).');

        const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.addEventListener('dataavailable', (event) => {
          if (event.data.size > 0 && connection.getReadyState() === 1) {
            connection.send(event.data);
          }
        });

        // Send smaller chunks for lower latency
        mediaRecorder.start(250); 
      });

      connection.on(LiveTranscriptionEvents.Transcript, (data) => {
        if (cancelledRef.current) return;
        const transcript = data.channel?.alternatives?.[0]?.transcript;
        if (transcript) checkTranscript(transcript);
      });

      connection.on(LiveTranscriptionEvents.Error, (err) => {
        console.error('🎙️ Deepgram SDK Error:', err);
      });

      connection.on(LiveTranscriptionEvents.Close, (ev) => {
        if (cancelledRef.current) return;
        setIsListening(false);
        if (mediaRecorderRef.current) mediaRecorderRef.current.stop();

        console.warn(`🎙️ Deepgram SDK Closed - Attempting reconnect...`);
        
        const delay = RECONNECT_DELAYS_MS[Math.min(retryCountRef.current, RECONNECT_DELAYS_MS.length - 1)];
        retryCountRef.current++;

        if (retryCountRef.current > RECONNECT_DELAYS_MS.length) {
          setConnectionError(true);
          return;
        }

        retryTimerRef.current = setTimeout(() => {
          if (!cancelledRef.current) connectToDeepgram(stream, apiKey);
        }, delay);
      });

    } catch (error) {
      console.error('🎙️ Deepgram Initialization Failed:', error);
      setConnectionError(true);
    }
  }, [checkTranscript]);

  useEffect(() => {
    if (!enabled) return;
    cancelledRef.current = false;
    
    const apiKey = import.meta.env.VITE_DEEPGRAM_API_KEY;
    if (!apiKey) return;

    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        connectToDeepgram(stream, apiKey);
      } catch (err) {
        setPermissionDenied(true);
      }
    })();

    return () => {
      cancelledRef.current = true;
      cleanup();
    };
  }, [enabled, connectToDeepgram, cleanup]);

  return { isListening, breachCount, permissionDenied, connectionError };
};
