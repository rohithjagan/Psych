// src/components/AudioProctor.jsx
// Invisible component — mounts Deepgram Nova-3 voice integrity during LiveTest.
// Fires onBreach(word, snippet) when a prohibited keyword is detected.

import { useEffect } from 'react';
import { useDeepgramVoice } from '../hooks/useDeepgramVoice';

const AudioProctor = ({ onBreach }) => {
  const { isListening, connectionError } = useDeepgramVoice({
    enabled: true,
    onKeywordDetected: onBreach,
  });

  useEffect(() => {
    if (isListening) console.log('🎙️ Deepgram Nova-3: Voice integrity active — keyword monitoring started.');
    if (connectionError) console.warn('⚠️ Deepgram Nova-3: WebSocket connection failed. Voice integrity offline.');
  }, [isListening, connectionError]);

  // Intentionally renders nothing — surveillance is invisible
  return null;
};

export default AudioProctor;
