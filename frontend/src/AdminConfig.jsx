import React from 'react';
import { Fingerprint, ArrowRight, Cpu, ArrowLeft, ShieldAlert } from 'lucide-react';

const AdminConfig = ({ onLaunch, onBack }) => {
  const handleLaunch = () => {
    onLaunch({ domain: 'psychometric' });
  };

  return (
    <div className="config-root">
      <div className="config-bg">
        <div className="config-bg__gradient" />
        <div className="config-bg__grid" />
      </div>

      {onBack && (
        <button className="config-back-btn" onClick={onBack}>
          <ArrowLeft size={15} strokeWidth={2} />
          <span>Back</span>
        </button>
      )}
      
      <div className="config-card">
        <div className="config-header">
          <div className="config-header__logo">
            <Cpu size={20} strokeWidth={1.5} />
          </div>
          <div>
            <div className="config-header__badge">AI-Powered Assessment</div>
            <h1 className="config-header__title">Psychometric Evaluation</h1>
            <p className="config-header__subtitle">Deep behavioral, trait-weighted, and mindset analysis.</p>
          </div>
        </div>

        <div className="config-body">
          <div className="config-section">
            <label className="config-section__label">
              <span className="config-section__label-dot" style={{ background: '#8b6b7a' }} />
              Assessment Readiness
            </label>
            
            <div className="readiness-card">
              <div className="readiness-card__icon">
                <Fingerprint size={28} strokeWidth={1.8} />
              </div>
              <div className="readiness-card__content">
                <h3 className="readiness-card__title">Pure Psychometrics</h3>
                <p className="readiness-card__desc">
                  This session dynamically adapts to your responses to evaluate cognitive patterns, situational judgment, and core personality traits.
                </p>
              </div>
            </div>

            <div className="info-box">
              <ShieldAlert size={18} className="info-box__icon" />
              <div className="info-box__text">
                <strong>Environment Check:</strong> Please ensure you are in a quiet, well-lit room. Camera, microphone, and full-screen permissions will be requested in the next step.
              </div>
            </div>
          </div>

          {/* CTA */}
          <button
            className="config-cta"
            onClick={handleLaunch}
          >
            <span>I'm Ready, Initialize Session</span>
            <ArrowRight size={16} strokeWidth={2} />
          </button>
        </div>
      </div>

      <style>{`
        /* ── Back Button ─────────────────────────────────── */
        .config-back-btn {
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
        .config-back-btn:hover {
          background: #f1f5f9;
          border-color: #cbd5e1;
          color: #334155;
          transform: translateX(-2px);
        }
        .config-back-btn:active {
          transform: translateX(0);
          background: #e2e8f0;
        }

        /* ── Root & Background ─────────────────────────────── */
        .config-root {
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

        .config-bg {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }

        .config-bg__gradient {
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at 30% 40%, rgba(95,122,158,0.06) 0%, transparent 50%),
                      radial-gradient(circle at 70% 60%, rgba(139,107,122,0.06) 0%, transparent 50%);
        }

        .config-bg__grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(148,163,184,0.08) 1px, transparent 1px),
            linear-gradient(90deg, rgba(148,163,184,0.08) 1px, transparent 1px);
          background-size: 48px 48px;
          mask-image: radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 100%);
        }

        /* ── Card ──────────────────────────────────────────── */
        .config-card {
          position: relative;
          width: 100%;
          max-width: 500px;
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
        .config-header {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          padding: 28px 28px 20px;
          border-bottom: 1px solid #e2e8f0;
          background: #ffffff;
        }

        .config-header__logo {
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

        .config-header__badge {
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

        .config-header__title {
          font-size: 20px;
          font-weight: 600;
          color: #1e293b;
          letter-spacing: -0.01em;
          margin: 0 0 4px;
          line-height: 1.2;
        }

        .config-header__subtitle {
          font-size: 14px;
          color: #64748b;
          margin: 0;
        }

        /* ── Body ───────────────────── */
        .config-body {
          padding: 28px 28px 32px;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        /* ── Section ───────────────────────────────────────── */
        .config-section {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .config-section__label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #475569;
        }

        .config-section__label-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
        }

        /* ── Readiness Card ───────────────────────────────── */
        .readiness-card {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 20px;
          border-radius: 18px;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          text-align: left;
        }

        .readiness-card__icon {
          flex-shrink: 0;
          width: 52px;
          height: 52px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #f1f5f9;
          color: #8b6b7a;
        }

        .readiness-card__content {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .readiness-card__title {
          font-size: 16px;
          font-weight: 600;
          color: #1e293b;
          margin: 0;
        }

        .readiness-card__desc {
          font-size: 13px;
          color: #64748b;
          line-height: 1.5;
          margin: 0;
        }

        /* ── Info Box ──────────────────────────────────────── */
        .info-box {
          display: flex;
          gap: 12px;
          padding: 16px;
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          color: #475569;
          margin-top: 4px;
        }

        .info-box__icon {
          flex-shrink: 0;
          margin-top: 2px;
          color: #64748b;
        }

        .info-box__text {
          font-size: 13px;
          line-height: 1.5;
        }

        /* ── CTA Button ────────────────────────────────────── */
        .config-cta {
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
          margin-top: 8px;
        }

        .config-cta:hover {
          background: #f8fafc;
          border-color: #94a3b8;
          color: #0f172a;
          transform: translateY(-2px);
          box-shadow: 0 8px 16px -8px rgba(0,0,0,0.1);
        }

        .config-cta:active {
          background: #f1f5f9;
          transform: translateY(0);
          box-shadow: 0 2px 4px rgba(0,0,0,0.02);
        }

        .config-cta:focus-visible {
          outline: none;
          box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px #94a3b8;
        }

        /* ── Mobile adjustments ────────────────────────────── */
        @media (max-width: 480px) {
          .config-body { padding: 20px; }
          .config-header { padding: 20px; }
          .readiness-card { padding: 16px; flex-direction: column; align-items: flex-start; text-align: left; }
        }
      `}</style>
    </div>
  );
};

export default AdminConfig;