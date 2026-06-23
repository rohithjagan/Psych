import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import AdminConfig from './AdminConfig';
import Instructions from './Instructions';
import PermissionsGate from './components/PermissionsGate';
import LiveTest from './components/LiveTest';
import ResultsDashboard from './components/ResultsDashboard';
import RecruiterDashboard from './components/RecruiterDashboard';
import { api } from './services/api';

const SESSION_KEY = 'sentient_session';

function loadSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); }
  catch { return null; }
}

function saveSession(data) {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(data)); }
  catch { }   // ignore quota errors
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export default function App() {
  const saved = loadSession();

  const [step, setStep] = useState(saved?.step || 'login');
  const [userEmail, setUserEmail] = useState(saved?.userEmail || '');
  const [userRole, setUserRole] = useState(saved?.userRole || 'candidate');
  const [testConfig, setTestConfig] = useState(saved?.testConfig || null);
  const [results, setResults] = useState(saved?.results || null);
  const [sessionId, setSessionId] = useState(saved?.sessionId || null);
  const [firstQuestion, setFirstQuestion] = useState(saved?.firstQuestion || null);
  const [loadingSession, setLoadingSession] = useState(false);

  useEffect(() => {
    saveSession({ step, userEmail, userRole, testConfig, results, sessionId, firstQuestion });
  }, [step, userEmail, userRole, testConfig, results, sessionId, firstQuestion]);

  const handleLogin = (user) => {
    setUserEmail(user.email);
    setUserRole(user.role);
    if (user.role === 'recruiter') {
      setStep('recruiter');
    } else {
      setTestConfig({ domain: 'psychometric' });
      setStep('permissions'); 
    }
  };

  const handleLaunch = (config) => {
    setTestConfig(config);
    setStep('permissions'); 
  };

  const handlePermissionsGranted = () => setStep('instructions');

  const handleStartTest = async () => {
    setLoadingSession(true);
    try {
      const res = await api.startSession();
      setSessionId(res.session.id);
      setFirstQuestion(res.firstQuestion);
      setStep('test');
    } catch (err) {
      console.error("Failed to start session:", err);
      alert("Failed to initialize assessment: " + err.message);
    } finally {
      setLoadingSession(false);
    }
  };

  const handleComplete = (completedSessionId) => {
    setResults({ sessionId: completedSessionId, email: userEmail });
    setStep('results');
  };

  const handleRestart = () => {
    clearSession();
    setResults(null);
    setTestConfig(null);
    setUserEmail('');
    setSessionId(null);
    setFirstQuestion(null);
    setUserRole('candidate');
    setStep('login');
  };

  const handleCloseResults = () => {
    if (userRole === 'recruiter') {
      setResults(null);
      setStep('recruiter');
    } else {
      handleRestart();
    }
  };

  if (loadingSession) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <div className="w-8 h-8 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 font-semibold text-sm">Initializing Secure Assessment Session...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {step === 'login' && <Login onLogin={handleLogin} />}
      
      {step === 'recruiter' && (
        <RecruiterDashboard
          onViewReport={(sessId, email) => {
            setResults({ sessionId: sessId, email });
            setStep('results');
          }}
          onLogout={handleRestart}
        />
      )}

      {step === 'admin' && <AdminConfig onLaunch={handleLaunch} onBack={handleRestart} />}
      
      {step === 'permissions' && (
        <PermissionsGate
          onAllGranted={handlePermissionsGranted}
          onBack={handleRestart}
        />
      )}
      
      {step === 'instructions' && (
        <Instructions
          config={testConfig}
          onStart={handleStartTest}
          onBack={() => setStep('permissions')}
        />
      )}
      
      {step === 'test' && (
        <LiveTest
          sessionId={sessionId}
          firstQuestion={firstQuestion}
          onComplete={handleComplete}
        />
      )}

      {step === 'results' && results && (
        <ResultsDashboard
          sessionId={results.sessionId}
          userEmail={results.email}
          onRestart={handleCloseResults}
        />
      )}
    </div>
  );
}