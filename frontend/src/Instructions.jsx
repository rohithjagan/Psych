import React, { useState } from 'react';
import screenfull from 'screenfull';
import { Cpu, Clock, HelpCircle, Shield, ArrowLeft } from 'lucide-react';

const Instructions = ({ config, onStart, onBack }) => {
  const [agreed, setAgreed] = useState(false);

  const handleStart = () => {
    if (screenfull.isEnabled) {
      screenfull.request();
      onStart();
    }
  };

  return (
    <div className="ins-root">
      {/* Subtle background pattern */}
      <div className="ins-bg">
        <div className="ins-bg__gradient" />
        <div className="ins-bg__grid" />
      </div>

      {onBack && (
        <button className="ins-back-btn" onClick={onBack}>
          <ArrowLeft size={15} strokeWidth={2} />
          <span>Back</span>
        </button>
      )}

      {/* Card */}
      <div className="ins-card">
        {/* Header */}
        <div className="ins-header">
          <div className="ins-header__logo">
            <Cpu size={20} strokeWidth={1.5} />
          </div>
          <div>
            <div className="ins-header__badge">Candidate Assessment Portal</div>
            <h1 className="ins-header__title">Examination Guidelines</h1>
            <div className="ins-header__meta">
              <span className="ins-header__meta-item" style={{ color: '#5f7a9e' }}>
                <Shield size={13} />
                Focus: <strong>{config?.type === 'engineering' ? config.domain.toUpperCase() : (config?.domain === 'psychometric' ? 'PSYCHOMETRICS' : 'CANDIDATE')}</strong>
              </span>
              <span className="ins-header__meta-sep">·</span>
              <span className="ins-header__meta-item" style={{ color: '#6b8f7a' }}>
                <Clock size={13} />
                Duration: <strong>30 Minutes</strong>
              </span>
              <span className="ins-header__meta-sep">·</span>
              <span className="ins-header__meta-item" style={{ color: '#5f7a9e' }}>
                <HelpCircle size={13} />
                Questions: <strong>30</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="ins-body">
          <h3 className="ins-section-title">Assessment Rules</h3>

          <ul className="ins-rules">
            <li className="ins-rule">
              <span className="ins-rule__number" style={{ background: '#5f7a9e20', color: '#5f7a9e' }}>1</span>
              <div className="ins-rule__content">
                <strong>Adaptive Environment:</strong> The test adapts to your response patterns. Do not attempt to reverse-engineer the logic.
              </div>
            </li>
            <li className="ins-rule">
              <span className="ins-rule__number" style={{ background: '#6b8f7a20', color: '#6b8f7a' }}>2</span>
              <div className="ins-rule__content">
                <strong>Integrity Monitoring:</strong> Tab switching, cursor movement anomalies, and browser interaction delays are logged.
              </div>
            </li>
            <li className="ins-rule">
              <span className="ins-rule__number" style={{ background: '#6b8f7a20', color: '#6b8f7a' }}>3</span>
              <div className="ins-rule__content">
                <strong>Ethical Constraints:</strong> Certain questions test judgment. There may be no "correct" answer, only a "preferred" one.
              </div>
            </li>
          </ul>

          {/* Agreement checkbox */}
          <div className="ins-agreement">
            <label className="ins-checkbox">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="ins-checkbox__input"
              />
              <span className="ins-checkbox__label">
                I confirm that I am the registered candidate and I agree to the data privacy policy.
              </span>
            </label>
          </div>

          {/* CTA Button */}
          <button
            className={`ins-cta ${!agreed ? 'ins-cta--disabled' : ''}`}
            disabled={!agreed}
            onClick={handleStart}
          >
            <span>Start Assessment</span>
          </button>
        </div>
      </div>

      <style>{`
        /* ── Back Button ─────────────────────────────────── */
        .ins-back-btn {
          position: absolute;
          top: 20px;
          left: 24px;
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 7px 14px 7px 10px;
          border-radius: 100px;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          color: #64748b;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          z-index: 10;
          box-shadow: 0 1px 3px rgba(0,0,0,0.06);
        }
        .ins-back-btn:hover {
          background: #f1f5f9;
          border-color: #cbd5e1;
          color: #334155;
          transform: translateX(-2px);
        }
        .ins-back-btn:active {
          transform: translateX(0);
          background: #e2e8f0;
        }

        /* ── Root & Background ─────────────────────────────── */
        .ins-root {
          height: 100vh;
          width: 100vw;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          position: relative;
          overflow: hidden;
          background: #f8fafc;
        }

        .ins-bg {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }

        .ins-bg__gradient {
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at 30% 40%, rgba(95,122,158,0.06) 0%, transparent 50%),
                      radial-gradient(circle at 70% 60%, rgba(107,143,122,0.06) 0%, transparent 50%);
        }

        .ins-bg__grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(148,163,184,0.08) 1px, transparent 1px),
            linear-gradient(90deg, rgba(148,163,184,0.08) 1px, transparent 1px);
          background-size: 48px 48px;
          mask-image: radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 100%);
        }

        /* ── Card ──────────────────────────────────────────── */
        .ins-card {
          position: relative;
          width: 100%;
          max-width: 620px;
          max-height: min(90vh, 700px);
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 28px;
          box-shadow: 0 20px 40px -12px rgba(0,0,0,0.12);
          overflow: hidden;
          animation: cardEntrance 0.5s cubic-bezier(0.16,1,0.3,1) both;
          display: flex;
          flex-direction: column;
        }

        @keyframes cardEntrance {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        /* ── Header ────────────────────────────────────────── */
        .ins-header {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          padding: 28px 28px 20px;
          border-bottom: 1px solid #e2e8f0;
          background: #ffffff;
        }

        .ins-header__logo {
          flex-shrink: 0;
          width: 44px;
          height: 44px;
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #475569;
        }

        .ins-header__badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #64748b;
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          padding: 4px 12px;
          border-radius: 100px;
          margin-bottom: 8px;
        }

        .ins-header__title {
          font-size: 22px;
          font-weight: 600;
          color: #1e293b;
          letter-spacing: -0.01em;
          margin: 0 0 8px;
          line-height: 1.2;
        }

        .ins-header__meta {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          font-size: 13px;
        }

        .ins-header__meta-item {
          display: flex;
          align-items: center;
          gap: 4px;
          font-weight: 500;
        }

        .ins-header__meta-item strong {
          font-weight: 600;
          color: #1e293b;
        }

        .ins-header__meta-sep {
          color: #94a3b8;
          font-size: 14px;
        }

        /* ── Body (scrollable) ─────────────────────────────── */
        .ins-body {
          padding: 28px 28px 32px;
          display: flex;
          flex-direction: column;
          gap: 28px;
          overflow-y: auto;
          flex: 1;
        }

        /* ── Section title ─────────────────────────────────── */
        .ins-section-title {
          font-size: 16px;
          font-weight: 600;
          color: #1e293b;
          margin: 0 0 4px;
          letter-spacing: -0.01em;
        }

        /* ── Rules list ────────────────────────────────────── */
        .ins-rules {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .ins-rule {
          display: flex;
          gap: 14px;
          align-items: flex-start;
        }

        .ins-rule__number {
          flex-shrink: 0;
          width: 32px;
          height: 32px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 15px;
          font-weight: 600;
          background: #f1f5f9;
          color: #475569;
        }

        .ins-rule__content {
          font-size: 14px;
          line-height: 1.6;
          color: #334155;
        }

        .ins-rule__content strong {
          font-weight: 600;
          color: #1e293b;
        }

        /* ── Agreement checkbox ────────────────────────────── */
        .ins-agreement {
          margin-top: 8px;
          padding: 16px 18px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 18px;
        }

        .ins-checkbox {
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
        }

        .ins-checkbox__input {
          width: 18px;
          height: 18px;
          margin: 0;
          accent-color: #5f7a9e;
          border-radius: 4px;
          border: 1px solid #cbd5e1;
          cursor: pointer;
        }

        .ins-checkbox__label {
          font-size: 14px;
          color: #475569;
          line-height: 1.5;
          user-select: none;
        }

        /* ── CTA Button ────────────────────────────────────── */
        .ins-cta {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          padding: 16px;
          border-radius: 18px;
          font-size: 16px;
          font-weight: 600;
          color: #1e293b;
          cursor: pointer;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          box-shadow: 0 2px 4px rgba(0,0,0,0.02);
          transition: all 0.2s ease;
          letter-spacing: 0.01em;
        }

        .ins-cta:hover:not(.ins-cta--disabled) {
          background: #f8fafc;
          border-color: #94a3b8;
          color: #0f172a;
          transform: translateY(-2px);
          box-shadow: 0 8px 16px -8px rgba(0,0,0,0.1);
        }

        .ins-cta:active:not(.ins-cta--disabled) {
          background: #f1f5f9;
          transform: translateY(0);
          box-shadow: 0 2px 4px rgba(0,0,0,0.02);
        }

        .ins-cta--disabled {
          opacity: 0.5;
          cursor: not-allowed;
          background: #f1f5f9;
          border-color: #e2e8f0;
          color: #94a3b8;
        }

        .ins-cta:focus-visible {
          outline: none;
          box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px #94a3b8;
        }

        /* ── Mobile adjustments ────────────────────────────── */
        @media (max-width: 480px) {
          .ins-header { padding: 20px; }
          .ins-body { padding: 20px; }
          .ins-header__meta { gap: 4px; }
        }
      `}</style>
    </div>
  );
};

export default Instructions;