// src/components/PermissionsGate.jsx
// Blocking step between Instructions and LiveTest.
// Requests mic + camera and cannot proceed until both are granted.

import React, { useState, useEffect } from 'react';
import { Mic, Video, ShieldCheck, AlertTriangle, Loader2, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';

const STATUS = {
  idle: 'idle',
  requesting: 'requesting',
  granted: 'granted',
  denied: 'denied',
};

const PermissionsGate = ({ onAllGranted, onBack }) => {
  const [mic, setMic] = useState(STATUS.idle);
  const [cam, setCam] = useState(STATUS.idle);
  const [stream, setStream] = useState(null);

  const allGranted = mic === STATUS.granted && cam === STATUS.granted;

  useEffect(() => {
    if (allGranted) {
      // Stop the test-stream — LiveTest will open its own
      stream?.getTracks().forEach(t => t.stop());
    }
  }, [allGranted, stream]);

  const requestPermissions = async () => {
    setMic(STATUS.requesting);
    setCam(STATUS.requesting);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      setStream(s);
      setMic(STATUS.granted);
      setCam(STATUS.granted);
    } catch (err) {
      const isAudio = err.message?.toLowerCase().includes('audio') || err.name === 'NotFoundError';
      if (isAudio) {
        setMic(STATUS.denied);
        setCam(STATUS.granted);
      } else {
        setMic(STATUS.denied);
        setCam(STATUS.denied);
      }
    }
  };

  const icon = (status) => {
    if (status === STATUS.idle) return null;
    if (status === STATUS.requesting) return <Loader2 size={16} className="animate-spin text-slate-400" />;
    if (status === STATUS.granted) return <CheckCircle2 size={16} className="text-emerald-500" />;
    if (status === STATUS.denied) return <XCircle size={16} className="text-rose-500" />;
  };

  const rowBg = (status) => {
    if (status === STATUS.granted) return 'bg-emerald-50 border-emerald-200';
    if (status === STATUS.denied) return 'bg-rose-50 border-rose-200';
    return 'bg-slate-50 border-slate-200';
  };

  return (
    <div style={{
      height: '100vh', width: '100vw',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '16px',
      fontFamily: "'Inter', system-ui, sans-serif",
      background: '#f8fafc',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background grid */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        backgroundImage: 'linear-gradient(rgba(148,163,184,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.07) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
      }} />

      {/* Back button */}
      {onBack && (
        <button
          onClick={onBack}
          style={{
            position: 'absolute', top: '20px', left: '24px',
            display: 'flex', alignItems: 'center', gap: '6px',
            padding: '7px 14px 7px 10px',
            borderRadius: '100px',
            border: '1px solid #e2e8f0',
            background: '#ffffff',
            color: '#64748b',
            fontSize: '13px',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            zIndex: 10,
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.color = '#334155'; e.currentTarget.style.transform = 'translateX(-2px)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#64748b'; e.currentTarget.style.transform = 'none'; }}
        >
          <ArrowLeft size={15} strokeWidth={2} />
          <span>Back</span>
        </button>
      )}

      <div style={{
        position: 'relative',
        width: '100%', maxWidth: '480px',
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: '24px',
        boxShadow: '0 20px 40px -12px rgba(0,0,0,0.12)',
        overflow: 'hidden',
        animation: 'pgEntrance 0.45s cubic-bezier(0.16,1,0.3,1) both',
      }}>
        {/* Header */}
        <div style={{ padding: '28px 28px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
          <div style={{
            width: '44px', height: '44px', flexShrink: 0,
            background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '14px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569',
          }}>
            <ShieldCheck size={20} strokeWidth={1.5} />
          </div>
          <div>
            <div style={{
              display: 'inline-block', fontSize: '11px', fontWeight: 700,
              letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748b',
              background: '#f1f5f9', border: '1px solid #e2e8f0',
              padding: '3px 12px', borderRadius: '100px', marginBottom: '8px',
            }}>Proctoring Setup</div>
            <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#1e293b', margin: '0 0 4px', lineHeight: 1.2 }}>
              Device Access Required
            </h1>
            <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>
              Microphone and camera are required for proctoring. This assessment cannot be started without both.
            </p>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '24px 28px 28px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Mic row */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '14px',
            padding: '14px 16px', borderRadius: '14px', border: '1px solid',
            transition: 'all 0.3s ease',
          }} className={rowBg(mic)}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
              background: mic === STATUS.granted ? '#d1fae5' : '#f1f5f9',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: mic === STATUS.granted ? '#059669' : '#475569',
            }}>
              <Mic size={18} strokeWidth={1.8} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#1e293b' }}>Microphone</div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                {mic === STATUS.idle && 'Required for multi-speaker detection'}
                {mic === STATUS.requesting && 'Requesting access…'}
                {mic === STATUS.granted && 'Access granted'}
                {mic === STATUS.denied && 'Access denied — please enable in browser settings'}
              </div>
            </div>
            {icon(mic)}
          </div>

          {/* Camera row */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '14px',
            padding: '14px 16px', borderRadius: '14px', border: '1px solid',
            transition: 'all 0.3s ease',
          }} className={rowBg(cam)}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
              background: cam === STATUS.granted ? '#d1fae5' : '#f1f5f9',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: cam === STATUS.granted ? '#059669' : '#475569',
            }}>
              <Video size={18} strokeWidth={1.8} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#1e293b' }}>Camera</div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                {cam === STATUS.idle && 'Required for gaze, face & device detection'}
                {cam === STATUS.requesting && 'Requesting access…'}
                {cam === STATUS.granted && 'Access granted'}
                {cam === STATUS.denied && 'Access denied — please enable in browser settings'}
              </div>
            </div>
            {icon(cam)}
          </div>

          {/* Denial notice */}
          {(mic === STATUS.denied || cam === STATUS.denied) && (
            <div style={{
              display: 'flex', gap: '10px', alignItems: 'flex-start',
              padding: '12px 14px', background: '#fef2f2',
              border: '1px solid #fca5a5', borderRadius: '12px',
            }}>
              <AlertTriangle size={16} style={{ color: '#dc2626', flexShrink: 0, marginTop: '1px' }} />
              <p style={{ fontSize: '12px', color: '#7f1d1d', margin: 0, lineHeight: 1.5 }}>
                To grant access: click the camera/lock icon in your browser's address bar → reset permissions → refresh this page.
              </p>
            </div>
          )}

          {/* Privacy note */}
          <div style={{
            padding: '12px 14px', background: '#f8fafc', border: '1px solid #e2e8f0',
            borderRadius: '12px', fontSize: '11px', color: '#64748b', lineHeight: 1.6,
            display: 'flex', gap: '8px', alignItems: 'flex-start',
          }}>
            <ShieldCheck size={13} style={{ flexShrink: 0, marginTop: '1px', color: '#475569' }} />
            <span><strong style={{ color: '#334155' }}>Privacy:</strong> All processing happens locally in your browser. No audio or video is ever transmitted or stored.</span>
          </div>

          {/* CTA */}
          {mic === STATUS.idle ? (
            <button onClick={requestPermissions} style={{
              width: '100%', padding: '15px', borderRadius: '14px',
              fontSize: '15px', fontWeight: 700, color: '#1e293b',
              background: '#ffffff', border: '1px solid #e2e8f0',
              cursor: 'pointer', transition: 'all 0.2s ease',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            }}
              onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.transform = 'none'; }}
            >
              <ShieldCheck size={16} /> Grant Permissions
            </button>
          ) : allGranted ? (
            <button onClick={onAllGranted} style={{
              width: '100%', padding: '15px', borderRadius: '14px',
              fontSize: '15px', fontWeight: 700, color: '#fff',
              background: '#1e293b', border: '1px solid #1e293b',
              cursor: 'pointer', transition: 'all 0.2s ease',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            }}
              onMouseEnter={e => { e.currentTarget.style.background = '#0f172a'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#1e293b'; e.currentTarget.style.transform = 'none'; }}
            >
              <CheckCircle2 size={16} /> Continue to Instructions
            </button>
          ) : (
            <div style={{
              width: '100%', padding: '15px', borderRadius: '14px',
              fontSize: '13px', fontWeight: 600, color: '#94a3b8',
              background: '#f1f5f9', textAlign: 'center',
            }}>
              Both permissions required to continue
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes pgEntrance {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default PermissionsGate;
