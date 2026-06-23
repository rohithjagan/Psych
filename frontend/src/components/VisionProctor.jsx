// src/components/VisionProctor.jsx
// Mounts MediaPipe camera surveillance with a live mini-feed thumbnail.
// Proof frame capture happens inside useVisionSurveillance (where videoRef lives).

import React from 'react';
import { useVisionSurveillance } from '../hooks/useVisionSurveillance';

const STATUS_COLORS = {
  focused: '#10b981',
  away:    '#f59e0b',
  no_face: '#ef4444',
};

const STATUS_LABELS = {
  focused: 'Gaze OK',
  away:    'Look Away!',
  no_face: 'No Face',
};

const VisionProctor = ({ onGazeAway, onMultipleFaces, onDeviceDetected }) => {
  const {
    gazeStatus,
    faceCount,
    detectedObjects,
    permissionDenied,
    modelsReady,
    videoRef,
  } = useVisionSurveillance({
    onGazeAway,
    onMultipleFaces,   // hook captures frame internally before calling this
    onDeviceDetected,
    enabled: true,
  });

  const dotColor  = STATUS_COLORS[gazeStatus] || '#94a3b8';
  const dotLabel  = STATUS_LABELS[gazeStatus]  || '---';
  const multiFlag = faceCount > 1;

  if (permissionDenied) return null;

  return (
    <div style={{
      position: 'fixed', bottom: '16px', right: '16px',
      zIndex: 9999,
      display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px',
      pointerEvents: 'none',
    }}>
      {/* Live camera thumbnail */}
      <div style={{
        position: 'relative', width: '120px', height: '90px',
        borderRadius: '10px', overflow: 'hidden',
        border: `2px solid ${dotColor}`,
        boxShadow: `0 0 12px ${dotColor}55`,
        background: '#0f172a',
        transition: 'border-color 0.4s ease, box-shadow 0.4s ease',
      }}>
        <video ref={videoRef} muted playsInline
          style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />

        {!modelsReady && (
          <div style={{
            position: 'absolute', inset: 0, background: 'rgba(15,23,42,0.8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ fontSize: '9px', color: '#94a3b8', textAlign: 'center', letterSpacing: '0.05em' }}>
              LOADING<br />AI MODEL
            </span>
          </div>
        )}

        {/* Live dot */}
        <div style={{ position: 'absolute', top: '5px', left: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <div style={{
            width: '6px', height: '6px', borderRadius: '50%',
            background: modelsReady ? '#10b981' : '#64748b',
            boxShadow: modelsReady ? '0 0 6px #10b981' : 'none',
            animation: modelsReady ? 'pulse 2s infinite' : 'none',
          }} />
          <span style={{ fontSize: '8px', fontWeight: 700, color: '#e2e8f0', letterSpacing: '0.1em' }}>LIVE</span>
        </div>

        {/* Gaze status badge */}
        {modelsReady && (
          <div style={{
            position: 'absolute', bottom: '5px', left: '50%', transform: 'translateX(-50%)',
            background: 'rgba(0,0,0,0.65)', borderRadius: '20px', padding: '2px 8px',
            display: 'flex', alignItems: 'center', gap: '4px',
          }}>
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: dotColor }} />
            <span style={{ fontSize: '8px', fontWeight: 700, color: '#e2e8f0', whiteSpace: 'nowrap' }}>
              {dotLabel}
            </span>
          </div>
        )}
      </div>

      {/* Alert badges */}
      {multiFlag && (
        <div style={{
          background: '#fef2f2', border: '1px solid #fca5a5',
          borderRadius: '8px', padding: '3px 8px',
          fontSize: '9px', fontWeight: 700, color: '#991b1b', letterSpacing: '0.05em',
        }}>
          👥 MULTI-PERSON DETECTED
        </div>
      )}

      {detectedObjects.length > 0 && (
        <div style={{
          background: '#fffbeb', border: '1px solid #fcd34d',
          borderRadius: '8px', padding: '3px 8px',
          fontSize: '9px', fontWeight: 700, color: '#92400e', letterSpacing: '0.05em',
        }}>
          📱 {detectedObjects.join(', ').toUpperCase()}
        </div>
      )}

      <style>{`
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
    </div>
  );
};

export default VisionProctor;
