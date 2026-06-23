import React, { useState, useEffect, useRef } from 'react';
import {
  Loader2, FileText, CheckCircle2, Activity, BarChart3, Eye, X,
  ShieldAlert, MousePointerClick, CheckCircle, Download,
  Mic, Video, Users, Smartphone, ZoomIn, BrainCircuit,
  Heart, Target, Sparkles
} from 'lucide-react';
import { api } from '../services/api';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import logo from '../assets/logo.jpg';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// ── Device Detection panel with proof frames ───────────────────────────────────
const DeviceDetectionPanel = ({ items, proofFrames }) => {
  const [enlargedFrame, setEnlargedFrame] = useState(null);
  const hasItems = items && items.length > 0;
  const hasFrames = proofFrames && proofFrames.length > 0;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8">
      <h4 className="font-bold text-lg uppercase tracking-widest text-slate-900 flex items-center gap-2 mb-4 border-b border-slate-200 pb-4">
        <Smartphone size={24} className={hasItems ? 'text-red-600' : 'text-emerald-600'} />
        Contraband Devices
      </h4>
      {hasItems ? (
        <div className="space-y-3">
          <div className="space-y-3 max-h-[120px] overflow-y-auto pr-1">
            {items.map((item, i) => (
              <div key={i} className="p-3 rounded-lg text-sm font-semibold"
                style={{ background: '#dc262610', border: '1px solid #dc262640', color: '#7f1d1d' }}>
                ⚠ {item}
              </div>
            ))}
          </div>

          {hasFrames && (
            <div>
              <p className="text-xs font-bold uppercase text-slate-500 mb-2">📷 Proof Frames:</p>
              <div className="flex gap-2 flex-wrap">
                {proofFrames.map((src, i) => (
                  <div key={i} className="relative group cursor-pointer" onClick={() => setEnlargedFrame(src)}>
                    <img src={src} alt={`Proof ${i + 1}`}
                      className="w-24 h-16 object-cover rounded border-2 border-red-300 opacity-90 hover:opacity-100 transition-opacity" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 rounded transition-opacity">
                      <ZoomIn size={16} className="text-white" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900">
          <CheckCircle size={20} />
          <span className="text-sm font-bold">No phones, laptops, or external devices detected on camera.</span>
        </div>
      )}

      {enlargedFrame && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setEnlargedFrame(null)}>
          <div className="relative">
            <img src={enlargedFrame} alt="Proof frame" className="max-w-full max-h-[80vh] rounded-lg shadow-2xl border-2 border-white" />
            <button onClick={() => setEnlargedFrame(null)}
              className="absolute -top-3 -right-3 bg-white rounded-full p-1 shadow-lg">
              <X size={18} className="text-slate-800" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ── Voice Integrity panel with detected-words permanent display ────────────────
const VoiceIntegrityPanel = ({ items, detectedWords }) => {
  const hasItems = items && items.length > 0;
  const hasWords = detectedWords && detectedWords.length > 0;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8">
      <h4 className="font-bold text-lg uppercase tracking-widest text-slate-900 flex items-center gap-2 mb-4 border-b border-slate-200 pb-4">
        <Mic size={24} className={hasItems ? 'text-red-600' : 'text-emerald-600'} />
        Voice Integrity
      </h4>
      {hasItems ? (
        <div className="space-y-4">
          <div className="space-y-3 max-h-[150px] overflow-y-auto pr-1">
            {items.map((item, i) => (
              <div key={i} className="p-3 rounded-lg text-sm font-semibold"
                style={{ background: '#dc262610', border: '1px solid #dc262640', color: '#7f1d1d' }}>
                ⚠ {item}
              </div>
            ))}
          </div>

          {hasWords && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-xs font-bold uppercase text-red-700 mb-2 flex items-center gap-1">
                💬 Text Proof (Captured Transcripts):
              </p>
              <div className="flex flex-wrap gap-1">
                {detectedWords.map((w, i) => (
                  <span key={i} className="bg-white text-red-800 border border-red-200 rounded px-2 py-0.5 font-bold text-xs shadow-sm">
                    &ldquo;{w}&rdquo;
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900">
          <CheckCircle size={20} />
          <span className="text-sm font-bold">No prohibited keywords detected. Voice channel clean (Deepgram Nova-3).</span>
        </div>
      )}
    </div>
  );
};

// ── Generic reusable proctoring panel ─────────────────────────────────────────
const ProctoringPanel = ({ icon: Icon, title, items, warningColor = '#dc2626', okMessage }) => {
  const hasItems = items && items.length > 0;
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8">
      <h4 className="font-bold text-lg uppercase tracking-widest text-slate-900 flex items-center gap-2 mb-4 border-b border-slate-200 pb-4">
        <Icon size={24} style={{ color: hasItems ? warningColor : '#059669' }} />
        {title}
      </h4>
      {hasItems ? (
        <div className="space-y-3 max-h-[200px] overflow-y-auto pr-1">
          {items.map((item, i) => (
            <div key={i} className="p-3 rounded-lg text-sm font-semibold" style={{
              background: warningColor + '10',
              border: `1px solid ${warningColor}40`,
              color: warningColor === '#dc2626' ? '#7f1d1d' : '#78350f',
            }}>⚠ {item}</div>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900">
          <CheckCircle size={20} />
          <span className="text-sm font-bold">{okMessage}</span>
        </div>
      )}
    </div>
  );
};

// ── Multi-Person panel with proof frames ───────────────────────────────────────
const MultiPersonPanel = ({ items, proofFrames }) => {
  const [enlargedFrame, setEnlargedFrame] = useState(null);
  const hasItems = items && items.length > 0;
  const hasFrames = proofFrames && proofFrames.length > 0;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8">
      <h4 className="font-bold text-lg uppercase tracking-widest text-slate-900 flex items-center gap-2 mb-4 border-b border-slate-200 pb-4">
        <Users size={24} className={hasItems ? 'text-red-600' : 'text-emerald-600'} />
        Multi-Person Detection
      </h4>
      {hasItems ? (
        <div className="space-y-3">
          <div className="space-y-3 max-h-[120px] overflow-y-auto pr-1">
            {items.map((item, i) => (
              <div key={i} className="p-3 rounded-lg text-sm font-semibold"
                style={{ background: '#dc262610', border: '1px solid #dc262640', color: '#7f1d1d' }}>
                ⚠ {item}
              </div>
            ))}
          </div>

          {hasFrames && (
            <div>
              <p className="text-xs font-bold uppercase text-slate-500 mb-2">📷 Proof Frames:</p>
              <div className="flex gap-2 flex-wrap">
                {proofFrames.map((src, i) => (
                  <div key={i} className="relative group cursor-pointer" onClick={() => setEnlargedFrame(src)}>
                    <img src={src} alt={`Proof ${i + 1}`}
                      className="w-24 h-16 object-cover rounded border-2 border-red-300 opacity-90 hover:opacity-100 transition-opacity" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 rounded transition-opacity">
                      <ZoomIn size={16} className="text-white" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900">
          <CheckCircle size={20} />
          <span className="text-sm font-bold">Only one face detected throughout the session.</span>
        </div>
      )}

      {enlargedFrame && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setEnlargedFrame(null)}>
          <div className="relative">
            <img src={enlargedFrame} alt="Proof frame" className="max-w-full max-h-[80vh] rounded-lg shadow-2xl border-2 border-white" />
            <button onClick={() => setEnlargedFrame(null)}
              className="absolute -top-3 -right-3 bg-white rounded-full p-1 shadow-lg">
              <X size={18} className="text-slate-800" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ── Radar Chart (pure SVG, no external lib) ────────────────────────────────────
const CustomSvgRadarChart = ({ data }) => {
  if (!data || data.length === 0) return null;
  const size = 320, cx = 160, cy = 160, r = 110, n = data.length, levels = 4;
  const angle = (i) => (Math.PI / 2) - (2 * Math.PI * i) / n;
  const point = (i, radius) => ({ x: cx + radius * Math.cos(angle(i)), y: cy - radius * Math.sin(angle(i)) });
  const gridPolygon = (lvl) => Array.from({ length: n }, (_, i) => { const p = point(i, (r * lvl) / levels); return `${p.x},${p.y}`; }).join(' ');
  const dataPolygon = data.map((d, i) => { const p = point(i, (d.score / 100) * r); return `${p.x},${p.y}`; }).join(' ');
  const cols = ['#5f7a9e', '#6b8f7a', '#8b6b7a', '#7a6b9e', '#9e7a5f', '#6b9e8f'];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {Array.from({ length: levels }, (_, lvl) => <polygon key={lvl} points={gridPolygon(lvl + 1)} fill="none" stroke="#e2e8f0" strokeWidth="1" />)}
        {data.map((d, i) => { const o = point(i, r); return <line key={i} x1={cx} y1={cy} x2={o.x} y2={o.y} stroke="#e2e8f0" strokeWidth="1" />; })}
        <polygon points={dataPolygon} fill="rgba(95,122,158,0.15)" stroke="#5f7a9e" strokeWidth="2.5" strokeLinejoin="round" />
        {data.map((d, i) => { const p = point(i, (d.score / 100) * r); return <circle key={i} cx={p.x} cy={p.y} r={5} fill={cols[i % cols.length]} stroke="#fff" strokeWidth="2" />; })}
        {data.map((d, i) => {
          const p = point(i, r + 30), anchor = p.x < cx - 4 ? 'end' : p.x > cx + 4 ? 'start' : 'middle';
          return (
            <g key={i}>
              <text x={p.x} y={p.y - 4} textAnchor={anchor} fill="#475569" fontSize="10.5" fontWeight="700" fontFamily="Inter,system-ui,sans-serif" letterSpacing="0.06em">{d.axis.toUpperCase()}</text>
              <text x={p.x} y={p.y + 11} textAnchor={anchor} fill={cols[i % cols.length]} fontSize="12" fontWeight="900" fontFamily="Inter,system-ui,sans-serif">{d.score}%</text>
            </g>
          );
        })}
        <text x={cx} y={cy - 6} textAnchor="middle" fill="#1e293b" fontSize="22" fontWeight="900" fontFamily="Inter,system-ui,sans-serif">{Math.round(data.reduce((s, d) => s + d.score, 0) / data.length)}</text>
        <text x={cx} y={cy + 11} textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="700" fontFamily="Inter,system-ui,sans-serif" letterSpacing="0.09em">AVG SCORE</text>
      </svg>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', maxWidth: '340px' }}>
        {data.map((d, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', fontWeight: 600, color: '#475569' }}>
            <div style={{ width: 9, height: 9, borderRadius: '50%', background: cols[i % cols.length] }} />
            {d.axis}: <span style={{ color: cols[i % cols.length], fontWeight: 800 }}>{d.score}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ── Integrity rating badge ─────────────────────────────────────────────────────
const IntegrityBadge = ({ rating }) => {
  const config = {
    'CLEAN': { bg: '#d1fae5', border: '#6ee7b7', text: '#065f46', dot: '#10b981' },
    'LOW RISK': { bg: '#fefce8', border: '#fde047', text: '#713f12', dot: '#eab308' },
    'MODERATE RISK': { bg: '#fff7ed', border: '#fb923c', text: '#7c2d12', dot: '#f97316' },
    'HIGH RISK': { bg: '#fef2f2', border: '#fca5a5', text: '#7f1d1d', dot: '#ef4444' },
  }[rating] || { bg: '#f1f5f9', border: '#e2e8f0', text: '#475569', dot: '#94a3b8' };

  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: '8px',
      padding: '6px 14px', borderRadius: '100px',
      background: config.bg, border: `1px solid ${config.border}`,
      fontSize: '13px', fontWeight: 700, color: config.text,
    }}>
      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: config.dot }} />
      INTEGRITY: {rating}
    </div>
  );
};

// ── Main component ─────────────────────────────────────────────────────────────
const ResultsDashboard = ({ sessionId, userEmail, onRestart }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSolutions, setShowSolutions] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const reportRef = useRef(null);

  useEffect(() => {
    if (!sessionId) return;
    setLoading(true);
    api.getReport(sessionId)
      .then(res => {
        setData(res);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load report:', err);
        setLoading(false);
      });
  }, [sessionId]);

  const rawAnswers = data?.answers || [];
  const fullTest = data?.questions || [];

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <Loader2 className="w-10 h-10 animate-spin text-slate-800" />
      <p className="text-slate-500 font-medium text-sm">Compiling proctoring & psychometric report…</p>
    </div>
  );

  if (!data) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-100 p-6">
      <div className="bg-white rounded-xl shadow-md border border-slate-300 p-8 max-w-md w-full text-center">
        <ShieldAlert className="w-12 h-12 text-red-600 mx-auto mb-4 animate-bounce" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Report Not Found</h2>
        <p className="text-slate-600 mb-6 text-sm">We could not load the evaluation report for this session. Please verify if the assessment has successfully completed.</p>
        <button onClick={onRestart} className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl shadow hover:bg-slate-800 transition-colors">
          Return to Dashboard
        </button>
      </div>
    </div>
  );

  const downloadPdfReport = async () => {
    if (!reportRef.current || isDownloading) return;
    setIsDownloading(true);

    try {
      // Collect all <style> tags from the current page
      const inlineStyles = Array.from(document.querySelectorAll('style'))
        .map(s => `<style>${s.textContent}</style>`)
        .join('\n');

      // Collect all <link rel="stylesheet"> hrefs
      const linkStyles = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
        .map(l => `<link rel="stylesheet" href="${l.href}">`)
        .join('\n');

      const reportHTML = reportRef.current.outerHTML;
      const candidateName = (data?.meta?.candidateName || 'candidate').replace(/\s+/g, '_');

      const printWindow = window.open('', '_blank', 'width=1000,height=800');
      if (!printWindow) {
        alert('Pop-up blocked. Please allow pop-ups for this site and try again.');
        setIsDownloading(false);
        return;
      }

      printWindow.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>AdaptAssess_Report_${candidateName}</title>
  ${linkStyles}
  ${inlineStyles}
  <style>
    @media print {
      html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; margin: 0; }
      /* hide the floating download button */
      button { display: none !important; }
    }
    body { background: #f1f5f9; font-family: Inter, system-ui, sans-serif; }
  </style>
</head>
<body>
  ${reportHTML}
  <script>
    window.onload = function () {
      setTimeout(function () { window.print(); }, 800);
    };
  <\/script>
</body>
</html>`);
      printWindow.document.close();
    } catch (err) {
      console.error('PDF generation failed:', err);
      alert(`Failed to generate PDF: ${err.message || err}`);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 p-6 md:p-12 font-sans relative" ref={reportRef}>
      <div className="max-w-5xl mx-auto space-y-8">

        {/* ── HEADER ────────────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-10 flex justify-between items-center flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <img src={logo} alt="Logo" className="w-16 h-16 object-contain rounded-xl border border-slate-200" />
            <div>
              <div className="flex items-center gap-3 mb-2 flex-wrap">
                <span className="bg-slate-800 text-white text-sm font-bold px-4 py-1 rounded uppercase">FINAL REPORT</span>
                <IntegrityBadge rating={data.meta.integrityRating} />
              </div>
              {data.meta.isPurePsych ? (
                <div>
                  <h1 className="text-4xl font-black text-slate-900 tracking-tight">{data.executiveSummary.score} / 100 Overall Match</h1>
                  <p className="text-lg text-slate-500 font-bold mt-1">Classification: {data.executiveSummary.archetype}</p>
                </div>
              ) : (
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">{data.executiveSummary.archetype}</h1>
              )}
            </div>
          </div>
          <div className="text-right">
            <span className="text-sm font-bold text-slate-500 uppercase">Recommendation</span>
            <div className={`text-3xl font-black uppercase ${data.executiveSummary.score >= 60 ? 'text-emerald-700' : 'text-slate-800'}`}>
              {data.executiveSummary.verdict}
            </div>
          </div>
        </div>

        {/* ── SCORE SUMMARY ─────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {(data.meta.isPurePsych ? [
            { label: 'Total Questions', value: data.stats.total, color: 'slate' },
            { label: 'Attempted', value: data.stats.total - data.stats.unattempted, color: 'emerald' },
            { label: 'Skipped', value: data.stats.unattempted, color: 'amber' },
            { label: 'Completion', value: data.stats.total > 0 ? Math.round(((data.stats.total - data.stats.unattempted) / data.stats.total) * 100) + '%' : '0%', color: 'purple' },
          ] : [
            { label: 'Graded Questions', value: data.stats.total, color: 'slate' },
            { label: 'Correct', value: data.stats.correct, color: 'emerald' },
            { label: 'Wrong', value: data.stats.wrong, color: 'rose' },
            { label: 'Unattempted', value: data.stats.unattempted, color: 'amber' },
          ]).map(({ label, value, color }) => (
            <div key={label} className={`bg-white rounded-xl shadow-sm border border-${color}-200 p-6 text-center`}>
              <div className={`text-sm font-bold text-${color}-600 uppercase mb-1`}>{label}</div>
              <div className={`text-4xl font-black text-${color}-600`}>{value}</div>
            </div>
          ))}
        </div>

        {/* ── NEW: ADVANCED PSYCHOMETRIC PROFILING ──────────────────────── */}
        {data.advancedPsychometrics && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8">
            <h3 className="text-slate-900 font-bold text-lg uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-slate-200 pb-4">
              <BrainCircuit size={24} className="text-purple-600" /> Advanced Psychometric Profiling
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {/* Big Five */}
              <div>
                <h4 className="font-bold text-sm text-slate-500 uppercase mb-4">Big Five Personality Traits</h4>
                <div className="space-y-4">
                  {data.advancedPsychometrics.bigFive.map((trait, i) => (
                    <div key={i}>
                      <div className="flex justify-between items-end mb-1">
                        <span className="text-sm font-bold text-slate-800">{trait.trait}</span>
                        <span className="text-xs font-bold text-slate-500">{trait.score}%</span>
                      </div>
                      <div className="h-2 bg-slate-200 rounded-full overflow-hidden mb-1">
                        <div className="h-full rounded-full bg-purple-600" style={{ width: `${trait.score}%` }} />
                      </div>
                      <p className="text-xs text-slate-500">{trait.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* MBTI, SJT, EI */}
              <div className="space-y-6">
                <div>
                  <h4 className="font-bold text-sm text-slate-500 uppercase mb-2">Myers-Briggs Type Indicator (MBTI)</h4>
                  <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <div className="text-3xl font-black text-slate-800 tracking-widest">{data.advancedPsychometrics.mbti}</div>
                    <p className="text-xs text-slate-600 leading-relaxed">Assesses personality preferences for recruitment, task assignment, and team building.</p>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-sm text-slate-500 uppercase mb-2">Situational Judgment Tests (SJTs)</h4>
                  <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <div className="text-3xl font-black text-slate-800">{data.advancedPsychometrics.sjtScore}%</div>
                    <p className="text-xs text-slate-600 leading-relaxed">Valuable for assessing behavioral tendencies and problem-solving skills in practical, ambiguous contexts.</p>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-sm text-slate-500 uppercase mb-2">Emotional Intelligence (EI)</h4>
                  <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <div className="text-3xl font-black text-slate-800">{data.advancedPsychometrics.eiScore}%</div>
                    <p className="text-xs text-slate-600 leading-relaxed">Capacity to recognize, understand, and manage own emotions and the emotions of others.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── NARRATIVE ─────────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8">
          <h3 className="text-slate-900 font-bold text-lg uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-slate-200 pb-4">
            <FileText size={24} className="text-slate-700" /> Analyst Summary
          </h3>
          <p className="text-lg text-slate-700 leading-relaxed font-medium">{data.executiveSummary.narrative}</p>
        </div>

        {/* ── NEW: TRAIT RADAR CHART ─────────────────────────────────────── */}
        {data.report?.radarAxes && Object.keys(data.report.radarAxes).length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8">
            <h3 className="text-slate-900 font-bold text-lg uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-slate-200 pb-4">
              <Target size={24} className="text-blue-600" /> Trait Alignment Radar
            </h3>
            <div className="w-full h-80">
              {isDownloading ? (
                <div className="flex justify-center items-center w-full h-full">
                  <RadarChart width={600} height={320} cx="50%" cy="50%" outerRadius="80%" data={Object.entries(data.report.radarAxes).map(([trait, score]) => ({ trait, score }))}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="trait" tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#94a3b8' }} />
                    <Radar name="Candidate" dataKey="score" stroke="#2563eb" fill="#3b82f6" fillOpacity={0.6} />
                  </RadarChart>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={Object.entries(data.report.radarAxes).map(([trait, score]) => ({ trait, score }))}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="trait" tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#94a3b8' }} />
                    <Radar name="Candidate" dataKey="score" stroke="#2563eb" fill="#3b82f6" fillOpacity={0.6} />
                  </RadarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        )}

        {/* ── NEW: DETAILED QUESTION REVIEW (GOVT EXAM STYLE) ───────────── */}
        {data.questionReviews && data.questionReviews.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8">
            <h3 className="text-slate-900 font-bold text-lg uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-slate-200 pb-4">
              <FileText size={24} className="text-indigo-600" /> Detailed Question Review
            </h3>
            <div className="space-y-6 max-h-[800px] overflow-y-auto pr-2">
              {data.questionReviews.map((review, i) => (
                <div key={i} className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                  <div className="p-4 bg-slate-100 border-b border-slate-200 flex justify-between items-center cursor-pointer"
                       onClick={(e) => {
                         const content = e.currentTarget.nextElementSibling;
                         if (content.style.display === 'none') {
                           content.style.display = 'block';
                         } else {
                           content.style.display = 'none';
                         }
                       }}>
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
                        Q{review.questionNumber}
                      </span>
                      <span className="font-bold text-slate-800 text-sm">{review.targetTrait}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {review.isOptimal ? (
                        <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-1 rounded border border-emerald-200 flex items-center gap-1"><CheckCircle2 size={14}/> Optimal</span>
                      ) : (
                        <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-1 rounded border border-amber-200">Suboptimal</span>
                      )}
                      <span className="text-slate-400 text-xs uppercase tracking-widest font-bold">Expand</span>
                    </div>
                  </div>
                  
                  <div className="p-6 space-y-4" style={{ display: 'none' }}>
                    <div className="bg-white p-4 rounded border border-slate-200 shadow-sm">
                      <p className="text-slate-800 font-medium italic text-sm">"{review.scenario}"</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {review.options.map(opt => {
                        let styleClass = "bg-white border-slate-200 text-slate-600";
                        if (opt.key === review.selectedKey && opt.key === review.idealKey) {
                          styleClass = "bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold ring-2 ring-emerald-500/20";
                        } else if (opt.key === review.selectedKey) {
                          styleClass = "bg-rose-50 border-rose-300 text-rose-900 font-semibold";
                        } else if (opt.key === review.idealKey) {
                          styleClass = "bg-blue-50 border-blue-300 text-blue-900 font-semibold ring-1 ring-blue-400 border-dashed";
                        }
                        
                        return (
                          <div key={opt.key} className={`p-3 rounded border text-sm ${styleClass} relative`}>
                            <span className="font-bold mr-2 uppercase">{opt.key}.</span>
                            {opt.text}
                            {opt.key === review.selectedKey && <span className="absolute -top-2 -right-2 bg-slate-800 text-white text-[10px] px-2 py-0.5 rounded font-bold shadow-sm">YOUR CHOICE</span>}
                            {opt.key === review.idealKey && opt.key !== review.selectedKey && <span className="absolute -top-2 -right-2 bg-blue-600 text-white text-[10px] px-2 py-0.5 rounded font-bold shadow-sm">IDEAL</span>}
                          </div>
                        )
                      })}
                    </div>

                    <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-lg mt-4 text-sm text-indigo-900">
                      <span className="font-bold uppercase tracking-widest text-[11px] block mb-2 opacity-80 flex items-center gap-1">
                        <Sparkles size={14}/> Psychometric Evaluation
                      </span>
                      {review.explanation}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── SECTION HEADER: Behavioral Telemetry ──────────────────────── */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-300" />
          <span className="text-xs font-bold uppercase tracking-widest text-slate-500 whitespace-nowrap">Behavioral Telemetry</span>
          <div className="h-px flex-1 bg-slate-300" />
        </div>

        {/* ── EXISTING: Focus + Hesitation ──────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <ProctoringPanel
            icon={ShieldAlert}
            title="Environment Integrity"
            items={data.focusBreaches}
            warningColor="#dc2626"
            okMessage="No environment breaches detected. High Integrity."
          />
          <ProctoringPanel
            icon={MousePointerClick}
            title="Decision Friction (Jitters)"
            items={data.hesitationMarkers}
            warningColor="#d97706"
            okMessage="No significant hover thrashing detected. Decisive."
          />
        </div>

        {/* ── SECTION HEADER: Advanced Proctoring ───────────────────────── */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-300" />
          <span className="text-xs font-bold uppercase tracking-widest text-slate-500 whitespace-nowrap">Advanced Proctoring</span>
          <div className="h-px flex-1 bg-slate-300" />
        </div>

        {/* ── NEW: Audio + Gaze ─────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <VoiceIntegrityPanel items={data.audioBreaches} detectedWords={data.audioBreachWords} />
          <ProctoringPanel
            icon={Eye}
            title="Gaze Fidelity"
            items={data.gazeAnomalies}
            warningColor="#d97706"
            okMessage="Iris remained screen-focused throughout. No gaze anomalies."
          />
        </div>

        {/* ── NEW: Multi-person + Devices ─────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <MultiPersonPanel items={data.multiPersonEvents} proofFrames={data.proofFrames} />
          <DeviceDetectionPanel items={data.deviceDetections} proofFrames={data.deviceFrames} />
        </div>

        {/* ── ACTION REVIEW + SKILLS MATRIX ─────────────────────────────── */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-300" />
          <span className="text-xs font-bold uppercase tracking-widest text-slate-500 whitespace-nowrap">Aptitude Analysis</span>
          <div className="h-px flex-1 bg-slate-300" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8 max-h-[500px] overflow-y-auto">
            <h4 className="font-bold text-lg uppercase text-slate-900 flex items-center gap-2 mb-6 sticky top-0 bg-white pb-2 border-b border-slate-200 z-10">
              <Activity size={24} /> Candidate Action Review
            </h4>
            <div className="space-y-4">
              {data.actionReview.map((review, i) => {
                let circleColor = 'bg-slate-200 text-slate-700';
                let textColor = 'text-slate-800';
                let boxBg = 'bg-slate-50 border-slate-200';
                if (review.status === 'correct') {
                  circleColor = 'bg-emerald-500 text-white';
                  textColor = 'text-emerald-900';
                  boxBg = 'bg-emerald-50 border-emerald-100';
                } else if (review.status === 'wrong') {
                  circleColor = 'bg-rose-500 text-white';
                  textColor = 'text-rose-900';
                  boxBg = 'bg-rose-50 border-rose-100';
                } else if (review.status === 'warning') {
                  circleColor = 'bg-amber-500 text-white';
                  textColor = 'text-amber-900';
                  boxBg = 'bg-amber-50 border-amber-100';
                }
                return (
                  <div key={i} className={`flex gap-4 items-start p-4 rounded-lg border ${boxBg}`}>
                    <div className={`flex-shrink-0 mt-1 w-8 h-8 rounded-full flex items-center justify-center font-black tracking-tighter text-[11px] shadow-sm ${circleColor}`}>
                      {typeof review.qNum === 'number' ? `Q${review.qNum}` : review.qNum}
                    </div>
                    <div className="flex flex-col w-full">
                      {review.texts.map((textItem, idx) => (
                        <p key={idx} className={`text-sm font-semibold leading-relaxed py-1.5 ${textColor} ${idx > 0 ? 'border-t border-black/10 mt-1' : ''}`}>
                          {textItem}
                        </p>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8 max-h-[500px] overflow-y-auto">
            <h4 className="font-bold text-lg uppercase text-slate-900 flex items-center gap-2 mb-6 sticky top-0 bg-white pb-2 border-b border-slate-200 z-10">
              <BarChart3 size={24} /> {data.meta.isPurePsych ? 'Trait Alignment' : 'Aptitude Diagnostics'}
            </h4>
            <div className="space-y-6">
              {data.skillsMatrix.map((skill, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-base font-bold text-slate-800">{skill.topic}</span>
                    <span className="text-base font-bold text-slate-900">
                      {data.meta.isPurePsych ? `${skill.attempted} Attempted` : `${skill.correct}/${skill.total}`}
                    </span>
                  </div>
                  <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${skill.score >= 70 ? 'bg-slate-800' : 'bg-slate-400'}`}
                      style={{ width: `${skill.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── SECTION HEADER: Soft Skills Profiling ──────────────── */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-300" />
          <span className="text-xs font-bold uppercase tracking-widest text-slate-500 whitespace-nowrap">Soft Skills Profiling</span>
          <div className="h-px flex-1 bg-slate-300" />
        </div>

        {data.softSkills && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8">
            <h3 className="text-slate-900 font-bold text-lg uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-slate-200 pb-4">
              <Heart size={24} className="text-rose-500" /> Character &amp; Interpersonal Metrics
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {data.softSkills.map((skill, i) => (
                <div key={i} style={{
                  background: `${skill.color}08`, border: `1px solid ${skill.color}30`,
                  borderRadius: '18px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '26px' }}>{skill.icon}</span>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: skill.color, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{skill.label}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ position: 'relative', width: '72px', height: '72px', flexShrink: 0 }}>
                      <svg width="72" height="72" viewBox="0 0 72 72">
                        <circle cx="36" cy="36" r="30" fill="none" stroke="#e2e8f0" strokeWidth="6" />
                        <circle cx="36" cy="36" r="30" fill="none" stroke={skill.color} strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={`${2 * Math.PI * 30}`}
                          strokeDashoffset={`${2 * Math.PI * 30 * (1 - skill.score / 100)}`}
                          transform="rotate(-90 36 36)" />
                      </svg>
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '15px', fontWeight: 900, color: '#1e293b' }}>
                        {skill.score}
                      </div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '100px', marginBottom: '8px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', borderRadius: '100px', background: skill.color, width: `${skill.score}%` }} />
                      </div>
                      <div style={{
                        fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em',
                        color: skill.score >= 75 ? '#059669' : skill.score >= 50 ? '#d97706' : '#dc2626'
                      }}>
                        {skill.score >= 75 ? 'High Proficiency' : skill.score >= 50 ? 'Moderate' : 'Needs Development'}
                      </div>
                    </div>
                  </div>
                  <p style={{ fontSize: '12px', color: '#64748b', lineHeight: 1.6, margin: 0 }}>{skill.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── SECTION HEADER: Overall Performance ────────────────── */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-300" />
          <span className="text-xs font-bold uppercase tracking-widest text-slate-500 whitespace-nowrap">Overall Performance</span>
          <div className="h-px flex-1 bg-slate-300" />
        </div>

        {data.performanceRadar && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-300 p-8">
            <h3 className="text-slate-900 font-bold text-lg uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-slate-200 pb-4">
              <Sparkles size={24} className="text-indigo-500" /> Candidate Performance Radar
            </h3>
            <div className="flex flex-col lg:flex-row items-center gap-10">
              <div className="flex-shrink-0">
                <CustomSvgRadarChart data={data.performanceRadar} />
              </div>
              <div className="flex-1 w-full">
                <div className="space-y-4">
                  {data.performanceRadar.map((d, i) => {
                    const cols = ['#5f7a9e', '#6b8f7a', '#8b6b7a', '#7a6b9e', '#9e7a5f', '#6b9e8f'];
                    const c = cols[i % cols.length];
                    return (
                      <div key={i}>
                        <div className="flex justify-between items-end mb-1">
                          <span className="text-sm font-bold text-slate-800">{d.axis}</span>
                          <span className="text-sm font-black" style={{ color: c }}>{d.score}%</span>
                        </div>
                        <div className="h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                          <div style={{ width: `${d.score}%`, background: c }} className="h-full rounded-full" />
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 font-medium">
                          {d.score >= 80 ? 'Exceptional' : d.score >= 65 ? 'Above Average' : d.score >= 45 ? 'Average' : 'Below Average'}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ marginTop: '24px', padding: '16px 20px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Composite Index</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#475569', marginTop: '2px' }}>Weighted avg across all dimensions</div>
                  </div>
                  <div style={{ fontSize: '36px', fontWeight: 900, color: '#1e293b' }}>
                    {Math.round(data.performanceRadar.reduce((s, d) => s + d.score, 0) / data.performanceRadar.length)}
                    <span style={{ fontSize: '16px', color: '#94a3b8', fontWeight: 600 }}>/100</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── FOOTER ────────────────────────────────────────────────────── */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 pt-8 border-t border-slate-200 mt-8">
          <button
            onClick={() => setShowSolutions(true)}
            className="flex items-center gap-2 px-8 py-4 bg-white border-2 border-slate-800 text-slate-800 text-lg font-bold rounded hover:bg-slate-100 transition-colors w-full md:w-auto justify-center"
          >
            <Eye size={20} /> View Solutions & Explanations
          </button>

          <div className="flex gap-4 w-full md:w-auto">
            <button
              onClick={downloadPdfReport}
              disabled={isDownloading}
              className="flex items-center gap-2 px-8 py-4 text-white text-lg font-bold rounded shadow transition-colors w-full md:w-auto justify-center bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isDownloading
                ? <><Loader2 size={20} className="animate-spin" /> Generating PDF…</>
                : <><Download size={20} /> Download PDF Report</>
              }
            </button>
            <button onClick={onRestart} className="px-8 py-4 bg-slate-900 text-white text-lg font-bold rounded shadow hover:bg-slate-800 transition-colors w-full md:w-auto justify-center">
              Close
            </button>
          </div>
        </div>
      </div>

      {/* ── SOLUTIONS MODAL ───────────────────────────────────────────────── */}
      {showSolutions && (
        <div className="fixed inset-0 bg-slate-900/80 z-50 flex justify-center p-4 md:p-10 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-4xl w-full p-8 relative shadow-2xl h-fit">
            <button onClick={() => setShowSolutions(false)} className="absolute top-6 right-6 p-2 bg-slate-100 hover:bg-slate-200 rounded-full">
              <X size={24} />
            </button>
            <h2 className="text-2xl font-black text-slate-900 mb-8 uppercase tracking-widest border-b pb-4">Assessment Key & Rationale</h2>

            <div className="space-y-8">
              {(data.meta.isPurePsych
                ? fullTest.filter(q => rawAnswers.some(a => a.questionId === q.id && a.selectedOption))
                : fullTest.filter(q => q.correct)
              ).map((q, idx) => {
                const userAns = rawAnswers.find(a => a.questionId === q.id);

                // ── PURE PSYCHOMETRIC RENDERING ──────────────────────────────
                if (data.meta.isPurePsych) {
                  const selectedOpt = userAns && userAns.selectedOption ? q.options.find(o => o.id === userAns.selectedOption) : null;
                  const traits = selectedOpt?.traitWeights || {};

                  return (
                    <div key={idx} className="p-6 rounded-lg border-2 bg-slate-50 border-purple-200">
                      <div className="flex items-center gap-3 mb-3">
                        <span className="px-3 py-1 text-xs font-bold rounded text-white bg-purple-600">
                          BEHAVIORAL ANALYSIS
                        </span>
                        <span className="text-sm font-bold text-slate-500 uppercase">{q.category}</span>
                      </div>
                      <p className="text-lg font-semibold text-slate-800 mb-4">{q.text}</p>

                      <div className="mb-4">
                        <div className="p-4 bg-white rounded border border-slate-200">
                          <span className="text-xs text-slate-500 font-bold block mb-1">Your Answer:</span>
                          <span className="text-slate-800 font-medium block">
                            {selectedOpt ? selectedOpt.text : 'Unattempted'}
                          </span>

                          {selectedOpt && (
                            <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-slate-100">
                              <span className="text-xs text-slate-500 font-bold block w-full mb-1 uppercase tracking-wider">Trait Impacts:</span>
                              {Object.entries(traits).filter(([k, v]) => v !== 0).map(([k, v]) => {
                                const traitName = { o: 'Openness', c: 'Conscientiousness', e: 'Extraversion', a: 'Agreeableness', n: 'Neuroticism', ei: 'Emotional Intelligence' }[k] || k;
                                const isPos = v > 0;
                                return (
                                  <span key={k} className={`px-2 py-1 text-xs font-bold rounded border ${isPos ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                                    {isPos ? '+' : ''}{v} {traitName}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 🚨 ACTIVE CHOICE MENTAL STATE 🚨 */}
                      {selectedOpt && (
                        <div className="p-4 bg-slate-800 text-slate-100 rounded text-sm leading-relaxed mb-6">
                          <div className="mb-2">
                            <span className="font-bold text-purple-400 mr-2">Your Mental State:</span>
                            {selectedOpt.explanation}
                          </div>
                          <div className="pt-2 border-t border-slate-700 mt-2">
                            <span className="font-bold text-blue-400 mr-2">Trait Rationale:</span>
                            <span className="text-slate-300">{selectedOpt.rationale}</span>
                          </div>
                        </div>
                      )}

                      {/* 🚨 4-WAY COMPARATIVE ANALYSIS 🚨 */}
                      <div className="border-t border-slate-200 pt-5">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 block">
                          Comparative Choice Analysis
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {q.options.map(opt => {
                            if (opt.id === selectedOpt?.id) return null; // Skip the one they already chose
                            return (
                              <div key={opt.id} className="p-4 bg-white border border-slate-200 rounded-lg shadow-sm text-xs flex flex-col gap-2">
                                <div className="font-bold text-slate-800 text-[13px] border-b border-slate-100 pb-2">
                                  If you chose: "{opt.text}"
                                </div>
                                <div className="text-slate-600">
                                  <strong className="text-slate-900">Mental State:</strong> {opt.explanation}
                                </div>
                                <div className="text-slate-600">
                                  <strong className="text-slate-900">Rationale:</strong> {opt.rationale}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                    </div>
                  );
                }

                // ── LOGIC / APTITUDE RENDERING ───────────────────────────────
                const isCorrect = userAns?.selectedOption === q.correct;
                const selectedOpt = userAns && userAns.selectedOption ? q.options.find(o => o.id === userAns.selectedOption) : null;

                return (
                  <div key={idx} className={`p-6 rounded-lg border-2 ${isCorrect ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
                    <div className="flex items-center gap-3 mb-3">
                      <span className={`px-3 py-1 text-xs font-bold rounded text-white ${isCorrect ? 'bg-emerald-600' : 'bg-rose-600'}`}>
                        {isCorrect ? 'CORRECT' : 'INCORRECT'}
                      </span>
                      <span className="text-sm font-bold text-slate-500 uppercase">{q.category}</span>
                    </div>
                    <p className="text-lg font-semibold text-slate-800 mb-4">{q.text}</p>
                    <div className="grid md:grid-cols-2 gap-4 mb-4">
                      <div className="p-4 bg-white rounded border border-slate-200">
                        <span className="text-xs text-slate-500 font-bold block mb-1">Your Answer:</span>
                        <span className="text-slate-800">
                          {selectedOpt ? selectedOpt.text : 'Unattempted'}
                        </span>
                      </div>
                      <div className="p-4 bg-white rounded border border-emerald-300 shadow-inner">
                        <span className="text-xs text-emerald-600 font-bold block mb-1">Optimal Behavior:</span>
                        <span className="text-slate-900 font-medium">{q.options.find(o => o.id === q.correct)?.text}</span>
                      </div>
                    </div>

                    {/* ACTIVE CHOICE LOGIC */}
                    {selectedOpt && (
                      <div className="p-4 bg-slate-800 text-slate-100 rounded text-sm leading-relaxed mb-6">
                        <div className="mb-2">
                          <span className="font-bold text-blue-400 mr-2">Explanation:</span>
                          {selectedOpt.explanation}
                        </div>
                        <div className="pt-2 border-t border-slate-700">
                          <span className="font-bold text-purple-400 mr-2">Rationale Focus:</span>
                          <span className="text-slate-300">{selectedOpt.rationale}</span>
                        </div>
                      </div>
                    )}

                    {/* ALTERNATIVE CHOICES LOGIC */}
                    <div className="border-t border-slate-200 pt-5">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 block">
                        Alternative Choice Analysis
                      </span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {q.options.map(opt => {
                          if (opt.id === selectedOpt?.id) return null;
                          return (
                            <div key={opt.id} className="p-4 bg-white border border-slate-200 rounded-lg shadow-sm text-xs flex flex-col gap-2">
                              <div className="font-bold text-slate-800 text-[13px] border-b border-slate-100 pb-2">
                                If you chose: "{opt.text}"
                              </div>
                              <div className="text-slate-600">
                                <strong className="text-slate-900">Explanation:</strong> {opt.explanation}
                              </div>
                              <div className="text-slate-600">
                                <strong className="text-slate-900">Rationale:</strong> {opt.rationale}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultsDashboard;