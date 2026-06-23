import React, { useState } from 'react';
import { Mail, ArrowRight, ShieldCheck, User, CalendarDays, Lock, UserCog } from 'lucide-react';
import { api, setToken } from '../services/api';
import logo from '../assets/logo.jpg';

const Login = ({ onLogin }) => {
  const [isRecruiter, setIsRecruiter] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    email: '',
    password: ''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isRecruiter) {
        // Recruiter Authenticated Login
        if (!formData.email.trim() || !formData.password.trim()) {
          throw new Error("Email and password are required.");
        }
        const res = await api.login(formData.email.trim(), formData.password);
        setToken(res.token);
        onLogin(res.user);
      } else {
        // Candidate Seamless Auto-Onboarding
        if (!formData.name.trim() || !formData.age.trim() || !formData.email.trim()) {
          throw new Error("All candidate fields are required.");
        }
        
        let res;
        try {
          // Attempt registration first
          res = await api.signup(
            formData.email.trim(),
            formData.name.trim(),
            "candidate-onboarding-password-hash-safe-2026",
            "candidate"
          );
        } catch (signupErr) {
          // If already registered, attempt direct login
          if (signupErr.message.includes("exists")) {
            res = await api.login(
              formData.email.trim(),
              "candidate-onboarding-password-hash-safe-2026"
            );
          } else {
            throw signupErr;
          }
        }
        
        setToken(res.token);
        onLogin(res.user);
      }
    } catch (err) {
      console.error("Authentication Error:", err);
      setError(err.message || "An unexpected authentication error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 font-sans relative">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <div className="flex justify-center mb-6">
          <img src={logo} alt="AdaptAssess Logo" className="w-20 h-20 object-contain rounded-2xl shadow-sm border border-slate-100" />
        </div>
        
        <h1 className="text-2xl font-black text-slate-900 text-center mb-2 tracking-tight">AdaptAssess Portal</h1>
        <p className="text-sm text-slate-500 text-center mb-6 font-medium">
          {isRecruiter ? "Sign in to access recruiter analytics." : "Enter details to initialize your evaluation."}
        </p>

        {/* Role Toggle Selector */}
        <div className="flex bg-slate-100 p-1 rounded-xl mb-6 border border-slate-200">
          <button
            type="button"
            onClick={() => { setIsRecruiter(false); setError(null); }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${!isRecruiter ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <User size={14} /> Candidate Mode
          </button>
          <button
            type="button"
            onClick={() => { setIsRecruiter(true); setError(null); }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${isRecruiter ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <UserCog size={14} /> Recruiter Access
          </button>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            ⚠ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isRecruiter ? (
            <>
              {/* Name Field */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-widest mb-2">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent transition-all"
                    placeholder="Jane Doe"
                  />
                </div>
              </div>

              {/* Age Field */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-widest mb-2">Age</label>
                <div className="relative">
                  <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="number"
                    name="age"
                    required
                    min="16"
                    max="99"
                    value={formData.age}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent transition-all"
                    placeholder="24"
                  />
                </div>
              </div>
            </>
          ) : null}

          {/* Email Field */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-widest mb-2">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent transition-all"
                placeholder="email@company.com"
              />
            </div>
          </div>

          {isRecruiter ? (
            /* Password Field for Recruiters */
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-widest mb-2">Security Key</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                <input
                  type="password"
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 mt-2 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 disabled:bg-slate-400 transition-all shadow-sm"
          >
            {loading ? "Authenticating..." : isRecruiter ? "Sign In" : "Register & Start"} 
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;