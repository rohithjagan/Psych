import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import {
  Users, BarChart3, ShieldAlert, Award, Search,
  TrendingUp, RefreshCw, LogOut, ArrowRight, UserCheck, AlertTriangle
} from 'lucide-react';
import logo from '../assets/logo.jpg';

export default function RecruiterDashboard({ onViewReport, onLogout }) {
  const [analytics, setAnalytics] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const analyticsRes = await api.getAdminAnalytics();
      const candidatesRes = await api.getAdminCandidates();
      setAnalytics(analyticsRes.analytics);
      setCandidates(candidatesRes.candidates || []);
    } catch (err) {
      console.error('Failed to load recruiter data:', err);
      setError(err.message || 'Failed to fetch recruiter statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getFilteredCandidates = () => {
    return candidates.filter(c => {
      const name = c.user?.name || '';
      const email = c.user?.email || '';
      const matchesSearch = name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            email.toLowerCase().includes(searchTerm.toLowerCase());
      
      const level = c.report?.validityLevel || 'HIGH';
      const matchesRisk = riskFilter === 'ALL' || level.toUpperCase() === riskFilter;

      return matchesSearch && matchesRisk;
    });
  };

  const getRiskBadgeStyles = (level) => {
    const l = level?.toUpperCase() || 'HIGH';
    if (l === 'HIGH') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (l === 'MODERATE') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  const getMatchScore = (radarAxes) => {
    if (!radarAxes) return 70;
    const values = Object.values(radarAxes);
    if (values.length === 0) return 70;
    return Math.round(values.reduce((sum, val) => sum + val, 0) / values.length);
  };

  const filtered = getFilteredCandidates();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <RefreshCw className="w-8 h-8 animate-spin text-slate-900" />
        <p className="text-slate-500 font-semibold text-sm">Loading Recruiter Analytics...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-12 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex justify-between items-center bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2">
              <img src={logo} alt="Logo" className="w-5 h-5 object-contain rounded" />
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Recruiter Admin Console</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">AdaptAssess Insights</h1>
          </div>
          <div className="flex gap-3">
            <button
              onClick={fetchData}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 transition-all active:scale-95"
            >
              <RefreshCw size={14} /> Refresh
            </button>
            <button
              onClick={onLogout}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all active:scale-95 shadow-sm"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
            <AlertTriangle size={16} /> <span>{error}</span>
          </div>
        )}

        {/* Stats Grid */}
        {analytics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold uppercase text-slate-500 tracking-wide">Completion Rate</span>
                <Users className="text-slate-400 w-4 h-4" />
              </div>
              <div className="text-3xl font-black text-slate-900">
                {(analytics.assessmentCompletionRate * 100).toFixed(0)}%
              </div>
              <p className="text-[10px] text-slate-500 font-medium mt-1">Total candidate completion</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold uppercase text-slate-500 tracking-wide">Average Integrity</span>
                <Award className="text-slate-400 w-4 h-4" />
              </div>
              <div className="text-3xl font-black text-slate-900">
                {analytics.averageIntegrity.toFixed(0)}%
              </div>
              <p className="text-[10px] text-slate-500 font-medium mt-1">Mean psychometric score</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold uppercase text-slate-500 tracking-wide">Average Validity</span>
                <BarChart3 className="text-slate-400 w-4 h-4" />
              </div>
              <div className="text-3xl font-black text-slate-900">
                {(analytics.averageValidity * 100).toFixed(0)}%
              </div>
              <p className="text-[10px] text-slate-500 font-medium mt-1">Proctoring environment validation</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold uppercase text-slate-500 tracking-wide">Top Trait Strength</span>
                <TrendingUp className="text-slate-400 w-4 h-4" />
              </div>
              <div className="text-3xl font-black text-slate-900 truncate">
                {analytics.topStrengths?.[0] || 'N/A'}
              </div>
              <p className="text-[10px] text-slate-500 font-medium mt-1">Leading organizational trait</p>
            </div>

          </div>
        )}

        {/* Global Breakdown */}
        {analytics && (analytics.topStrengths?.length > 0 || analytics.commonDevelopmentAreas?.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div>
              <h3 className="text-xs font-bold uppercase text-slate-500 tracking-widest mb-4 flex items-center gap-1.5">
                <UserCheck size={14} className="text-emerald-600" /> Organizational Talents
              </h3>
              <div className="space-y-2">
                {analytics.topStrengths.map((trait, i) => (
                  <div key={i} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold">
                    <span>{trait}</span>
                    <span className="bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">Top Trait</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase text-slate-500 tracking-widest mb-4 flex items-center gap-1.5">
                <ShieldAlert size={14} className="text-amber-600" /> Improvement Gaps
              </h3>
              <div className="space-y-2">
                {analytics.commonDevelopmentAreas.map((trait, i) => (
                  <div key={i} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold">
                    <span>{trait}</span>
                    <span className="bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">Growth Area</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Candidate List Title */}
        <div className="flex justify-between items-center flex-wrap gap-4 pt-4 border-t border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Evaluated Candidates</h2>
            <p className="text-xs text-slate-500 font-medium">Click candidate rows to view granular reports.</p>
          </div>
          
          <div className="flex gap-3 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search candidates..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-64 pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-slate-800 transition-all shadow-sm"
              />
            </div>
            {/* Filter */}
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-slate-800 shadow-sm"
            >
              <option value="ALL">All Environments</option>
              <option value="HIGH">Clean Environment</option>
              <option value="MODERATE">Moderate Risk</option>
              <option value="LOW">High Risk</option>
            </select>
          </div>
        </div>

        {/* Candidates Directory Table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-slate-500 font-bold text-sm">
              No candidates found matching the query.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    <th className="py-4 px-6">Name</th>
                    <th className="py-4 px-6">Email</th>
                    <th className="py-4 px-6">Psychometric Match</th>
                    <th className="py-4 px-6">Proctor Validity</th>
                    <th className="py-4 px-6">Completed Date</th>
                    <th className="py-4 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                  {filtered.map((c, i) => {
                    const match = getMatchScore(c.report?.radarAxes);
                    const riskStyle = getRiskBadgeStyles(c.report?.validityLevel);
                    return (
                      <tr key={i} className="hover:bg-slate-50 transition-colors">
                        <td className="py-4 px-6 font-bold text-slate-900">{c.user?.name || 'Unknown'}</td>
                        <td className="py-4 px-6 text-slate-500">{c.user?.email || 'N/A'}</td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <div className="w-12 bg-slate-100 rounded-full h-2.5 overflow-hidden">
                              <div className="bg-slate-900 h-full rounded-full" style={{ width: `${match}%` }} />
                            </div>
                            <span className="font-bold">{match}%</span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${riskStyle}`}>
                            {c.report?.validityLevel || 'HIGH'}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-slate-400">
                          {c.report?.createdAt ? new Date(c.report.createdAt).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => onViewReport(c.session?.id, c.user?.email)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white font-bold text-[10px] rounded-lg hover:bg-slate-800 transition-all"
                          >
                            Report <ArrowRight size={10} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
