import React, { useState, useEffect, useRef, useMemo } from 'react';
import { User, AppState, Group, EvolutionStep } from './types';
import { THINKERING_LOGO, THINK_FULL_LOGO } from './constants';
import { GeminiService } from './services/geminiService';
import { IdentityService } from './services/identityService';
import { 
  Plus, Search, Send, LogOut, Home, ChevronRight, Sparkles, Clock, Activity, Mic, MicOff, User as UserIcon, Copy, Check, Globe, Lock, Compass, ArrowLeft, MoreHorizontal, UserPlus, Trash2, Key, RefreshCw, Mail, Zap, Smile, Rocket
} from 'lucide-react';

const TAGLINE = "Shaping your team's ideas into one vision.";

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [view, setView] = useState<AppState>(AppState.AUTH);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [newGroupIsPublic, setNewGroupIsPublic] = useState(true);
  const [copied, setCopied] = useState(false);
  
  const [groups, setGroups] = useState<Group[]>(() => {
    try {
      const saved = localStorage.getItem('thinkaurus_groups');
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  const [activeGroupId, setActiveGroupId] = useState<string | null>(() => {
    return localStorage.getItem('thinkaurus_active_group');
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [discoverySearch, setDiscoverySearch] = useState('');
  const [feedbackInput, setFeedbackInput] = useState('');
  const [isEvolving, setIsEvolving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isAppLoading, setIsAppLoading] = useState(true);
  
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const geminiRef = useRef<GeminiService | null>(null);

  const activeGroup = useMemo(() => 
    (groups || []).find(g => g?.id === activeGroupId), 
  [groups, activeGroupId]);

  const allRegisteredUsers = useMemo(() => IdentityService.getUsers(), [groups]);

  const portfolioGroups = useMemo(() => {
    if (!currentUser || !Array.isArray(groups)) return [];
    const q = (searchQuery || '').toLowerCase();
    return groups.filter(g => {
      if (!g) return false;
      const isMember = (g.members || []).includes(currentUser.email) || (g.adminEmails || []).includes(currentUser.email);
      const matchesSearch = (g.name || '').toLowerCase().includes(q) || (g.idea?.currentText || '').toLowerCase().includes(q);
      return isMember && matchesSearch;
    });
  }, [groups, currentUser, searchQuery]);

  const discoverableGroups = useMemo(() => {
    if (!currentUser || !Array.isArray(groups)) return [];
    const q = (discoverySearch || '').toLowerCase();
    return groups.filter(g => {
      if (!g || !g.isPublic) return false;
      const isNotMember = !(g.members || []).includes(currentUser.email) && !(g.adminEmails || []).includes(currentUser.email);
      const matchesSearch = (g.name || '').toLowerCase().includes(q) || (g.idea?.currentText || '').toLowerCase().includes(q);
      return isNotMember && matchesSearch;
    });
  }, [groups, currentUser, discoverySearch]);

  useEffect(() => {
    const init = async () => {
      try {
        const user = await IdentityService.getSession();
        if (user) {
          setCurrentUser(user);
          const savedId = localStorage.getItem('thinkaurus_active_group');
          const exists = (groups || []).some(g => g?.id === savedId);
          setView(savedId && exists ? AppState.DASHBOARD : AppState.SELECTION);
        }
      } catch (e) { console.error(e); } finally { setIsAppLoading(false); }
    };
    init();
    geminiRef.current = new GeminiService();
  }, []);

  useEffect(() => { localStorage.setItem('thinkaurus_groups', JSON.stringify(groups || [])); }, [groups]);
  useEffect(() => { 
    if (activeGroupId) localStorage.setItem('thinkaurus_active_group', activeGroupId);
    else localStorage.removeItem('thinkaurus_active_group');
  }, [activeGroupId]);

  const handleCreateGroup = async (name: string) => {
    if (!name?.trim() || !currentUser) return;
    setIsCreatingGroup(true);
    setStatusMsg("Architecting project vision...");
    try {
      const result = await geminiRef.current!.evolveIdea("A new collaborative project named " + name, `Establish a professional founding vision for "${name}".`);
      const newGroup: Group = {
        id: crypto.randomUUID(),
        name,
        adminEmails: [currentUser.email],
        members: [currentUser.email],
        pendingJoiners: [],
        isPublic: newGroupIsPublic,
        config: { maxIterations: 50, timeLimitMinutes: 1440 },
        idea: {
          currentText: result.updatedText,
          iteration: 1,
          startTime: Date.now(),
          lastUpdated: Date.now(),
          essenceEmoji: result.essenceEmoji,
          ratings: result.ratings,
          history: [{ id: crypto.randomUUID(), timestamp: Date.now(), author: 'Idea Architect AI', authorEmail: 'system@thinkaurus.ai', changeDescription: 'Foundational vision drafted.', previousText: '...', newText: result.updatedText }],
          happyUsers: []
        }
      };
      setGroups(p => [...(p || []), newGroup]);
      setActiveGroupId(newGroup.id);
      setIsCreateModalOpen(false);
      setView(AppState.DASHBOARD);
    } catch (err) { console.error(err); } finally { setIsCreatingGroup(false); setStatusMsg(null); }
  };

  const handleJoinGroup = (groupId: string) => {
    if (!currentUser) return;
    setGroups(prev => prev.map(g => g.id === groupId ? { ...g, members: [...new Set([...g.members, currentUser.email])] } : g));
    setActiveGroupId(groupId);
    setView(AppState.DASHBOARD);
    setStatusMsg("Added to Group.");
    setTimeout(() => setStatusMsg(null), 2000);
  };

  const updateGroupState = (result: any) => {
    setGroups(prev => (prev || []).map(g => g?.id === activeGroupId ? {
      ...g,
      idea: {
        ...g.idea,
        currentText: result.updatedText,
        iteration: g.idea.iteration + 1,
        essenceEmoji: result.essenceEmoji,
        lastUpdated: Date.now(),
        ratings: result.ratings,
        history: [{ 
          id: crypto.randomUUID(), 
          timestamp: Date.now(), 
          author: currentUser?.name || 'Architect', 
          authorEmail: currentUser?.email || '', 
          changeDescription: result.changeSummary, 
          previousText: g.idea.currentText, 
          newText: result.updatedText 
        }, ...(g.idea.history || [])]
      }
    } : g));
  };

  const handleEvolution = async () => {
    if (!feedbackInput?.trim() || !activeGroup || isEvolving) return;
    setIsEvolving(true); 
    setStatusMsg("Evolving vision...");
    try {
      const result = await geminiRef.current!.evolveIdea(activeGroup.idea.currentText, feedbackInput);
      if (!result.error) { 
        updateGroupState(result); 
        setFeedbackInput(''); 
        setStatusMsg("Vision updated.");
      } else {
        setStatusMsg("Safety violation or error.");
      }
    } finally { setIsEvolving(false); setTimeout(() => setStatusMsg(null), 2000); }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          setIsEvolving(true); setStatusMsg("Transcribing vision...");
          try {
            const result = await geminiRef.current!.transcribeAndEvolve(activeGroup!.idea.currentText, base64Audio);
            updateGroupState(result);
            setStatusMsg("Voice evolution complete.");
          } finally { setIsEvolving(false); setTimeout(() => setStatusMsg(null), 2000); }
        };
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err) { 
      console.error(err); 
      setStatusMsg("Microphone access denied.");
      setTimeout(() => setStatusMsg(null), 2000);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const copyToClipboard = () => {
    if (activeGroup) {
      navigator.clipboard.writeText(activeGroup.idea.currentText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleLogout = () => {
    IdentityService.logout();
    setCurrentUser(null);
    setView(AppState.AUTH);
    setActiveGroupId(null);
  };

  if (isAppLoading) return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-6">
      <div className="w-16 h-16 border-4 border-sky-500/10 border-t-sky-500 rounded-full animate-spin" />
      <p className="text-[10px] font-black uppercase tracking-widest-xl text-sky-500 animate-pulse">Initializing Systems</p>
    </div>
  );

  if (view === AppState.AUTH || !currentUser) {
    return <Auth onLogin={(u) => { setCurrentUser(u); setView(AppState.SELECTION); }} />;
  }

  const showOverlay = activeGroup?.idea?.ratings && (
    activeGroup.idea.ratings.practicality > 90 || 
    activeGroup.idea.ratings.silliness > 90 || 
    activeGroup.idea.ratings.dino > 90
  );

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden">
      {/* Dynamic Nav */}
      <nav className="fixed top-0 left-0 right-0 z-40 glass-panel-heavy border-b border-white/5 px-6 sm:px-12 py-5 flex items-center justify-between shadow-2xl safe-top">
        <div className="cursor-pointer hover:scale-105 active:scale-95 transition-all duration-300" onClick={() => { setActiveGroupId(null); setView(AppState.SELECTION); }}>
          {THINKERING_LOGO("h-7 sm:h-9")}
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <button 
            onClick={() => { setView(AppState.SELECTION); setActiveGroupId(null); }} 
            className={`p-3 rounded-2xl transition-all duration-300 ${view === AppState.SELECTION ? 'bg-sky-500 text-slate-950 shadow-lg glow-sky' : 'bg-white/5 hover:bg-white/10 text-slate-400'}`}
          >
            <Home size={20} />
          </button>
          <button 
            onClick={() => { setView(AppState.GROUP_SEARCH); setActiveGroupId(null); }} 
            className={`p-3 rounded-2xl transition-all duration-300 ${view === AppState.GROUP_SEARCH ? 'bg-amber-500 text-slate-950 shadow-lg glow-amber' : 'bg-white/5 hover:bg-white/10 text-slate-400'}`}
          >
            <Compass size={20} />
          </button>
          <div className="h-6 w-px bg-white/10 mx-1" />
          <button onClick={handleLogout} className="p-3 rounded-2xl bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-all duration-300">
            <LogOut size={20} />
          </button>
        </div>
      </nav>

      <main className="flex-1 mt-24 sm:mt-32 px-4 sm:px-12 max-w-7xl mx-auto w-full pb-64">
        {view === AppState.SELECTION && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
              <div className="space-y-3">
                <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-tight">Active <span className="text-sky-500">Portfolio</span></h1>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-sky-500/20 flex items-center justify-center border border-sky-500/30">
                    <UserIcon size={14} className="text-sky-500" />
                  </div>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest-xl">
                    Profiling: @{currentUser.username}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsCreateModalOpen(true)} 
                className="group flex items-center gap-4 px-10 py-5 bg-sky-600 hover:bg-sky-500 rounded-3xl text-white font-black text-[11px] uppercase tracking-widest-xl transition-all hover:scale-105 active:scale-95 shadow-2xl glow-sky"
              >
                <Plus size={20} strokeWidth={3} className="group-hover:rotate-90 transition-transform duration-500" /> New vision
              </button>
            </header>

            <div className="relative max-w-md group">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-sky-500 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Search groups..." 
                value={searchQuery} 
                onChange={e => setSearchQuery(e.target.value)} 
                className="w-full bg-slate-900/40 border border-white/5 rounded-3xl pl-14 pr-6 py-5 text-xs font-medium outline-none transition-all focus:border-sky-500/30 focus:bg-slate-900/60" 
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 sm:gap-10">
              {portfolioGroups.length > 0 ? portfolioGroups.map(g => (
                <div 
                  key={g.id} 
                  className="glass-panel p-10 rounded-4xl hover:border-sky-500/40 transition-all duration-500 cursor-pointer group relative overflow-hidden" 
                  onClick={() => { setActiveGroupId(g.id); setView(AppState.DASHBOARD); }}
                >
                  <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-30 transition-opacity">
                    <Sparkles size={48} className="text-sky-500" />
                  </div>
                  <div className="flex flex-col gap-8 h-full">
                    <div className="flex items-center justify-between">
                      <div className="w-20 h-20 rounded-3xl bg-slate-950 flex items-center justify-center text-5xl group-hover:scale-110 transition-transform duration-500 border border-white/10 shadow-inner">
                        {g.idea?.essenceEmoji || '💡'}
                      </div>
                      <div className="px-3 py-1 rounded-full bg-slate-950/50 border border-white/5">
                        {g.isPublic ? <Globe size={14} className="text-sky-400" /> : <Lock size={14} className="text-amber-500" />}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-1 line-clamp-1">{g.name}</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-sky-500 bg-sky-500/10 px-3 py-1 rounded-lg uppercase tracking-widest">Stage {g.idea?.iteration || 0}.0</span>
                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{g.members.length} Members</span>
                      </div>
                      <p className="text-sm text-slate-400 italic leading-relaxed line-clamp-3 mt-4 pt-4 border-t border-white/5">
                        "{g.idea?.currentText || 'Vision in progress...'}"
                      </p>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="col-span-full py-32 text-center border border-dashed border-slate-800 rounded-5xl bg-white/[0.01]">
                  <Activity size={64} strokeWidth={1} className="mx-auto text-slate-800 mb-8 animate-pulse" />
                  <p className="text-slate-600 text-[10px] font-black uppercase tracking-widest-xl">No group seeds established</p>
                </div>
              )}
            </div>
          </div>
        )}

        {view === AppState.DASHBOARD && activeGroup && (
          /* key is used to trigger a full re-mount/refresh when the idea iteration evolves */
          <div key={activeGroup.idea.iteration} className="space-y-12 animate-in slide-in-from-bottom-10 duration-700">
            <header className="flex flex-col md:flex-row items-start md:items-end justify-between gap-8">
              <div className="space-y-4">
                <button onClick={() => { setView(AppState.SELECTION); setActiveGroupId(null); }} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-sky-400 transition flex items-center gap-2 group mb-2">
                  <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Back to Portfolio
                </button>
                <div className="flex items-center gap-6">
                  <h1 className="text-5xl sm:text-6xl font-black uppercase tracking-tight leading-none">{activeGroup.name}</h1>
                  <div className="hidden sm:block">
                    {activeGroup.isPublic ? <Globe size={28} className="text-sky-500/30" /> : <Lock size={28} className="text-amber-500/30" />}
                  </div>
                </div>
                <p className="text-sm font-bold text-sky-400 uppercase tracking-widest-xl opacity-80">{TAGLINE}</p>
              </div>
              <div className="flex gap-3">
                 <button className="p-4 rounded-2xl bg-white/5 text-slate-400 hover:bg-white/10 transition-colors">
                   <UserPlus size={20} />
                 </button>
                 <button className="p-4 rounded-2xl bg-white/5 text-slate-400 hover:bg-white/10 transition-colors">
                   <MoreHorizontal size={20} />
                 </button>
              </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              {/* Main Vision Display and Rating Buttons - Expanded to col-span-9 */}
              <div className="lg:col-span-9 space-y-10">
                <div className="flex flex-col md:flex-row gap-6 items-start relative">
                  {/* Rating Buttons on the Left */}
                  <div className="flex flex-row md:flex-col gap-4 w-full md:w-auto md:min-w-[180px]">
                    <div className="flex-1 md:w-full glass-panel p-6 rounded-3xl border-white/5 hover:border-sky-500/40 transition-all duration-300 group">
                      <div className="flex items-center gap-3 mb-2">
                        <Zap size={16} className="text-sky-400" />
                        <span className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Practicality</span>
                      </div>
                      <div className="text-2xl font-black text-white">{activeGroup.idea?.ratings?.practicality || 0}%</div>
                    </div>
                    <div className="flex-1 md:w-full glass-panel p-6 rounded-3xl border-white/5 hover:border-amber-500/40 transition-all duration-300 group">
                      <div className="flex items-center gap-3 mb-2">
                        <Smile size={16} className="text-amber-400" />
                        <span className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Silliness</span>
                      </div>
                      <div className="text-2xl font-black text-white">{activeGroup.idea?.ratings?.silliness || 0}%</div>
                    </div>
                    <div className="flex-1 md:w-full glass-panel p-6 rounded-3xl border-sky-500/20 bg-sky-500/5 hover:border-sky-500/60 transition-all duration-300 group glow-sky">
                      <div className="flex items-center gap-3 mb-2">
                        <Rocket size={16} className="text-sky-400" />
                        <span className="text-[9px] font-black uppercase text-sky-400 tracking-widest">Dino-Rating</span>
                      </div>
                      <div className="text-2xl font-black text-white">{activeGroup.idea?.ratings?.dino || 0}%</div>
                    </div>
                  </div>

                  {/* Master Vision Card */}
                  <div className={`flex-1 glass-panel p-12 sm:p-24 rounded-5xl relative overflow-hidden transition-all duration-700 min-h-[500px] flex items-center ${isEvolving ? 'animate-pulse-soft border-sky-500/60 glow-sky' : 'border-white/10 shadow-3xl'}`}>
                    {/* Excellent Idea Overlay - Cyber Dino graphic */}
                    {showOverlay && (
                      <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center bg-sky-500/10 backdrop-blur-[4px] animate-in zoom-in duration-1000">
                        <div className="opacity-20 transform -rotate-12 scale-150 grayscale hover:grayscale-0 transition-all duration-1000">
                          {THINK_FULL_LOGO("w-full h-full max-w-lg")}
                        </div>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-4">
                           <div className="bg-sky-500 text-slate-950 font-black uppercase tracking-widest-xl px-16 py-6 rounded-full text-[16px] shadow-[0_0_80px_rgba(14,165,233,0.8)] rotate-2 border-4 border-white/20">
                             Architect Approved
                           </div>
                           <p className="text-[10px] font-black text-sky-400 uppercase tracking-widest-xl animate-pulse">Vision Protocol Verified</p>
                        </div>
                      </div>
                    )}

                    <button onClick={copyToClipboard} className="absolute top-10 right-10 p-4 rounded-2xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all duration-300 group z-40 active:scale-90">
                      {copied ? <Check size={20} className="text-green-500" /> : <Copy size={20} />}
                    </button>
                    
                    {/* Background Accents */}
                    <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl" />
                    <div className="absolute -top-20 -right-20 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl" />

                    <div className="flex flex-col md:flex-row items-center md:items-start gap-12 sm:gap-16 relative z-10 w-full">
                      <div className="flex-shrink-0 w-32 h-32 sm:w-48 sm:h-48 bg-slate-950 rounded-[3rem] flex items-center justify-center text-7xl sm:text-9xl shadow-2xl border border-white/10 relative group">
                        <div className="absolute inset-0 bg-sky-500/5 rounded-[3rem] animate-pulse" />
                        <span className="relative z-10 group-hover:scale-110 transition-transform duration-500">{activeGroup.idea?.essenceEmoji || '💡'}</span>
                      </div>
                      <div className="space-y-10 flex-1 text-center md:text-left">
                        <div className="inline-flex items-center gap-3 bg-slate-950/80 border border-white/10 px-5 py-2.5 rounded-2xl">
                          <Sparkles size={16} className="text-sky-500 animate-spin-slow" />
                          <span className="text-[11px] font-black uppercase text-sky-400 tracking-widest-xl">Evolution Stage {activeGroup.idea?.iteration || 0}.0</span>
                        </div>
                        {/* Master Vision Text with halved font size: text-base sm:text-2xl */}
                        <p className="text-base sm:text-2xl font-medium text-slate-100 italic tracking-tight leading-tight">
                          "{activeGroup.idea?.currentText || 'Developing vision...'}"
                        </p>
                        
                        {/* Member Display */}
                        <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-6">
                          {activeGroup.members.map((memberEmail) => {
                            const userMatch = allRegisteredUsers.find(u => u.email === memberEmail);
                            const displayName = userMatch ? userMatch.username : memberEmail.split('@')[0];
                            const isMe = memberEmail === currentUser?.email;
                            return (
                              <div 
                                key={memberEmail} 
                                className={`group/member flex items-center gap-3 px-6 py-3 rounded-2xl border transition-all duration-500 hover:scale-105 ${
                                  isMe 
                                    ? 'bg-sky-500/10 border-sky-500/30 shadow-lg glow-sky' 
                                    : 'bg-slate-950/40 border-white/5 hover:border-white/20'
                                }`}
                              >
                                <div className="relative">
                                  <div className={`w-2.5 h-2.5 rounded-full ${isMe ? 'bg-sky-400 animate-pulse' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'}`} />
                                  {isMe && <div className="absolute inset-0 bg-sky-400 rounded-full animate-ping opacity-20" />}
                                </div>
                                <span className={`text-[11px] font-black uppercase tracking-widest-xl ${isMe ? 'text-sky-400' : 'text-slate-300'}`}>
                                  {displayName}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sidebar: Evolution Log - Shrunk to col-span-3 */}
              <div className="lg:col-span-3 space-y-8 h-fit">
                <div className="flex items-center justify-between px-2">
                  <div className="flex items-center gap-3">
                    <Clock size={18} className="text-slate-500" />
                    <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-widest-xl">Group Log</h3>
                  </div>
                </div>
                <div className="space-y-6 max-h-[700px] overflow-y-auto pr-4 custom-scrollbar">
                  {(activeGroup.idea?.history || []).map((step, idx) => (
                    <div key={step.id} className="relative pl-8 border-l-2 border-slate-900 pb-8 last:pb-0">
                      <div className={`absolute -left-[9px] top-2 w-4 h-4 rounded-full transition-all duration-700 border-4 border-slate-950 ${idx === 0 ? 'bg-sky-500 scale-125 glow-sky' : 'bg-slate-800'}`} />
                      <div className="glass-panel p-8 rounded-3xl hover:bg-white/[0.05] transition-all duration-300 group">
                        <div className="flex justify-between items-start mb-4">
                          <span className="text-[10px] font-black uppercase text-sky-500 tracking-widest">{step.author}</span>
                        </div>
                        <p className="text-[11px] font-black text-white uppercase tracking-wider mb-4 leading-relaxed group-hover:text-sky-400 transition-colors">
                          {step.changeDescription}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Bottom Dock */}
      {view === AppState.DASHBOARD && activeGroup && (
        <footer className="fixed bottom-0 left-0 right-0 p-8 sm:p-12 bg-gradient-to-t from-slate-950 via-slate-950/95 to-transparent z-50 pointer-events-none">
          <div className="max-w-4xl mx-auto flex items-center gap-4 sm:gap-6 animate-in slide-in-from-bottom-8 duration-700 delay-300 pointer-events-auto">
            <button 
              onClick={isRecording ? stopRecording : startRecording} 
              className={`p-7 sm:p-8 rounded-4xl glass-panel-heavy transition-all duration-500 ${isRecording ? 'bg-rose-600/30 text-rose-500 border-rose-500/50 mic-active scale-110' : 'bg-sky-600/10 text-sky-500 hover:bg-sky-600/20 glow-sky active:scale-90'}`}
            >
              {isRecording ? <MicOff size={28} /> : <Mic size={28} />}
            </button>
            <div className="flex-1 relative group">
              <div className="glass-panel-heavy p-3 rounded-4xl border-white/10 group-focus-within:border-sky-500/50 transition-all duration-500 shadow-2xl">
                <div className="flex items-center gap-3">
                  <input 
                    type="text" 
                    placeholder="Describe a vision evolution..." 
                    value={feedbackInput} 
                    onChange={e => setFeedbackInput(e.target.value)} 
                    onKeyDown={e => e.key === 'Enter' && handleEvolution()} 
                    className="flex-1 bg-transparent px-8 py-5 text-sm sm:text-base font-medium text-white outline-none placeholder:text-slate-600" 
                  />
                  <button 
                    onClick={handleEvolution} 
                    disabled={isEvolving || !feedbackInput.trim()} 
                    className="px-10 py-6 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800/40 disabled:text-slate-700 text-white font-black rounded-3xl transition-all duration-300 uppercase text-[11px] tracking-widest-xl flex items-center gap-4 shadow-xl active:scale-95"
                  >
                    {isEvolving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><span className="hidden sm:inline">Evolve</span><Send size={18} /></>}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </footer>
      )}

      {/* Modals & Overlays */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-slate-950/95 backdrop-blur-xl animate-in fade-in duration-500">
          <div className="glass-panel-heavy w-full max-w-xl rounded-5xl p-12 sm:p-20 shadow-3xl space-y-16 border-white/10">
            <div className="text-center space-y-4">
              <h3 className="text-4xl font-black uppercase tracking-tight">Initialize <span className="text-sky-500">Vision</span></h3>
            </div>
            <div className="space-y-10">
              <div className="space-y-4">
                <input 
                  autoFocus 
                  id="pname" 
                  placeholder="e.g. Lunar Colony OS" 
                  className="w-full px-10 py-7 bg-slate-950/50 border border-white/10 rounded-4xl text-xl text-white outline-none focus:ring-2 focus:ring-sky-500/50 transition-all placeholder:text-slate-800" 
                />
              </div>
              <div className="pt-10 space-y-6">
                <button 
                  onClick={() => handleCreateGroup((document.getElementById('pname') as HTMLInputElement).value)} 
                  disabled={isCreatingGroup} 
                  className="w-full py-8 bg-sky-600 hover:bg-sky-500 rounded-4xl text-white font-black uppercase text-[12px] tracking-widest-xl shadow-2xl transition-all active:scale-95 disabled:bg-slate-800"
                >
                  {isCreatingGroup ? 'Architecting...' : 'Plant Seed'}
                </button>
                <button 
                  onClick={() => setIsCreateModalOpen(false)} 
                  className="w-full py-2 text-slate-600 text-[10px] font-black uppercase tracking-widest-xl hover:text-white transition-colors"
                >
                  Discard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {statusMsg && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 z-50 px-10 py-5 bg-sky-950/90 border border-sky-500/40 text-white font-black text-[10px] uppercase rounded-full shadow-2xl animate-bounce tracking-widest-xl backdrop-blur-xl">
          {statusMsg}
        </div>
      )}
    </div>
  );
};

const Auth: React.FC<{ onLogin: (u: User) => void }> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const result = await IdentityService.login(email, password, true);
      if ('error' in result) setError(result.error);
      else onLogin(result.user);
    } catch (e) { setError("Identity vault inaccessible."); } finally { setLoading(false); }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const result = await IdentityService.register({ name: username, username, email, password, isAdmin: false });
      if ('error' in result) setError(result.error);
      else {
        const loginResult = await IdentityService.login(email, password, true);
        if ('user' in loginResult) onLogin(loginResult.user);
      }
    } catch (e) { setError("Identity failed."); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative">
      <div className="w-full max-w-lg flex flex-col items-center z-10 animate-in fade-in zoom-in-95 duration-1000">
        <div className="flex flex-col items-center justify-center py-10 sm:py-16 text-center">
          <div className="mb-12 hover:scale-105 transition-transform duration-1000 drop-shadow-[0_0_50px_rgba(14,165,233,0.3)]">
            {THINK_FULL_LOGO("h-64 sm:h-80")}
          </div>
        </div>
        
        <div className="w-full glass-panel-heavy p-10 sm:p-14 rounded-5xl shadow-3xl border-white/10">
          <h2 className="text-2xl font-black text-white text-center mb-12 uppercase tracking-widest-xl">
            {mode === 'register' ? 'Registration' : 'Welcome'}
          </h2>
          
          {error && (
            <div className="mb-10 p-5 bg-rose-500/10 border border-rose-500/30 rounded-3xl text-rose-500 text-[10px] font-black uppercase text-center">
              {error}
            </div>
          )}
          
          <form onSubmit={mode === 'login' ? handleLogin : handleRegister} className="space-y-6">
            {mode === 'register' && (
              <div className="relative">
                <Activity className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
                <input 
                  type="text" 
                  placeholder="Username" 
                  value={username} 
                  onChange={e => setUsername(e.target.value)} 
                  className="w-full pl-16 pr-10 py-6 bg-slate-950/50 border border-white/5 rounded-3xl text-white outline-none focus:ring-2 focus:ring-sky-500/50 text-sm transition-all" 
                />
              </div>
            )}

            <div className="relative">
              <Mail className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
              <input 
                type="text" 
                placeholder="Email" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                className="w-full pl-16 pr-10 py-6 bg-slate-950/50 border border-white/5 rounded-3xl text-white outline-none focus:ring-2 focus:ring-sky-500/50 text-sm transition-all" 
              />
            </div>

            <div className="relative">
              <Key className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
              <input 
                type="password" 
                placeholder="Password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                className="w-full pl-16 pr-10 py-6 bg-slate-950/50 border border-white/5 rounded-3xl text-white outline-none focus:ring-2 focus:ring-sky-500/50 text-sm transition-all" 
              />
            </div>
            
            <button 
              disabled={loading} 
              className="w-full py-7 bg-sky-600 hover:bg-sky-500 text-white font-black rounded-4xl shadow-2xl glow-sky uppercase tracking-widest-xl text-[11px] transition-all active:scale-95 mt-8 disabled:bg-slate-800"
            >
              {loading ? 'Processing...' : (mode === 'login' ? 'Start' : 'Authorize')}
            </button>
          </form>

          <div className="mt-12 flex flex-col items-center gap-6">
            <button 
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              className="text-[11px] font-black uppercase tracking-widest text-slate-500 hover:text-sky-400 transition-colors duration-300"
            >
              {mode === 'login' ? 'Create New User' : 'Access Point'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;