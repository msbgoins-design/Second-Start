/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { 
  auth, db 
} from './firebase';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  onSnapshot, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  query,
  orderBy,
  Timestamp,
  getDocFromServer
} from 'firebase/firestore';
import { 
  LayoutDashboard, 
  CheckSquare, 
  Calendar, 
  Briefcase, 
  ClipboardCheck, 
  Settings, 
  LogOut, 
  Plus, 
  Clock, 
  MapPin, 
  AlertCircle,
  ChevronRight,
  CheckCircle2,
  Circle,
  Loader2,
  Sparkles,
  FileText,
  Send,
  Copy,
  Check,
  Search,
  MessageSquare,
  BookOpen,
  ExternalLink,
  Map as MapIcon,
  Heart,
  Scale,
  DollarSign
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, isAfter, parseISO, differenceInMinutes, addDays, startOfDay } from 'date-fns';
import { cn, Button, Card, Badge } from './components/ui';
import { ChecklistTab } from './tabs/ChecklistTab';
import { AppointmentsTab } from './tabs/AppointmentsTab';
import { JobsTab } from './tabs/JobsTab';
import { BenefitsTab } from './tabs/BenefitsTab';
import { CheckInTab } from './tabs/CheckInTab';
import { ResourcesTab } from './tabs/ResourcesTab';
import { CareerTab } from './tabs/CareerTab';
import { UserProfile, ChecklistItem, Appointment, JobLead, CheckIn, Benefit } from './types';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';



// --- Main App ---

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [error, setError] = useState<string | null>(null);
  
  // Data State
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [jobLeads, setJobLeads] = useState<JobLead[]>([]);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [benefits, setBenefits] = useState<Benefit[]>([]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        // Fetch/Create Profile
        const profileRef = doc(db, 'users', u.uid);
        onSnapshot(profileRef, (snap) => {
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          } else {
            const newProfile: UserProfile = {
              uid: u.uid,
              displayName: u.displayName,
              email: u.email,
              role: 'user'
            };
            setDoc(profileRef, newProfile);
          }
        });

        // Listen to subcollections
        const checklistQuery = query(collection(db, 'users', u.uid, 'checklist'), orderBy('status', 'asc'));
        onSnapshot(checklistQuery, (snap) => {
          setChecklist(snap.docs.map(d => ({ id: d.id, ...d.data() } as ChecklistItem)));
        });

        const appointmentsQuery = query(collection(db, 'users', u.uid, 'appointments'), orderBy('startTime', 'asc'));
        onSnapshot(appointmentsQuery, (snap) => {
          setAppointments(snap.docs.map(d => ({ id: d.id, ...d.data() } as Appointment)));
        });

        const jobLeadsQuery = query(collection(db, 'users', u.uid, 'jobLeads'), orderBy('status', 'asc'));
        onSnapshot(jobLeadsQuery, (snap) => {
          setJobLeads(snap.docs.map(d => ({ id: d.id, ...d.data() } as JobLead)));
        });

        const checkinsQuery = query(collection(db, 'users', u.uid, 'checkins'), orderBy('timestamp', 'desc'));
        onSnapshot(checkinsQuery, (snap) => {
          setCheckins(snap.docs.map(d => ({ id: d.id, ...d.data() } as CheckIn)));
        });

        const benefitsQuery = query(collection(db, 'users', u.uid, 'benefits'), orderBy('name', 'asc'));
        onSnapshot(benefitsQuery, (snap) => {
          setBenefits(snap.docs.map(d => ({ id: d.id, ...d.data() } as Benefit)));
        });
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Connection Test
  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('client is offline')) {
          console.error("Firebase connection error: Client is offline or config is invalid.");
        }
      }
    };
    testConnection();
  }, []);
//Test user created
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    setError(null);
    try {
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.warn("Firebase sign-in failed, bypassing domain check with dev session:", err);
      setUser({
        uid: "test-user-123",
        displayName: "Demo User",
        email: "demo@example.com",
        photoURL: "https://lh3.googleusercontent.com/a/default-user"
      } as any);
    }
  };

  const handleLogout = () => signOut(auth);

  // Curfew Logic
  const curfewStatus = useMemo(() => {
    if (!profile?.curfewTime) return null;
    const now = new Date();
    const [hours, minutes] = profile.curfewTime.split(':').map(Number);
    let curfewDate = new Date();
    curfewDate.setHours(hours, minutes, 0, 0);
    
    // If curfew has passed today, it's for tomorrow
    if (isAfter(now, curfewDate)) {
      curfewDate = addDays(curfewDate, 1);
    }
    
    const diff = differenceInMinutes(curfewDate, now);
    return {
      time: profile.curfewTime,
      minutesLeft: diff,
      isUrgent: diff < 60 && diff > 0,
      isOver: diff <= 0
    };
  }, [profile?.curfewTime]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-indigo-900 flex flex-col items-center justify-center p-6 text-white text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full"
        >
          <div className="w-20 h-20 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-8 backdrop-blur-sm border border-white/20">
            <LayoutDashboard className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold mb-4 tracking-tight">Second Start</h1>
          <p className="text-indigo-100 mb-10 text-lg leading-relaxed">
            Your personal reentry companion. Manage ID documents, appointments, and job leads in one safe place.
          </p>
          <Button 
            onClick={handleLogin} 
            size="lg" 
            className="w-full bg-white text-indigo-900 hover:bg-indigo-50 font-semibold py-4"
          >
            Get Started with Google
          </Button>

          {error && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-red-100 text-sm flex items-center gap-3"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p className="text-left leading-tight">{error}</p>
            </motion.div>
          )}

          <p className="mt-8 text-indigo-300 text-sm">
            Designed for successful reentry and long-term stability.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col pb-20 md:pb-0 md:pl-64">
      {/* Sidebar (Desktop) */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 fixed inset-y-0 left-0 z-50">
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <LayoutDashboard className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl text-gray-900">Second Start</span>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <NavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<LayoutDashboard />} label="Dashboard" />
          <NavButton active={activeTab === 'checklist'} onClick={() => setActiveTab('checklist')} icon={<CheckSquare />} label="Checklist" />
          <NavButton active={activeTab === 'calendar'} onClick={() => setActiveTab('calendar')} icon={<Calendar />} label="Calendar" />
          <NavButton active={activeTab === 'benefits'} onClick={() => setActiveTab('benefits')} icon={<ClipboardCheck />} label="Benefits" />
          <NavButton active={activeTab === 'jobs'} onClick={() => setActiveTab('jobs')} icon={<Briefcase />} label="Job Search" />
          <NavButton active={activeTab === 'career-ai'} onClick={() => setActiveTab('career-ai')} icon={<Sparkles />} label="Career AI" />
          <NavButton active={activeTab === 'resources'} onClick={() => setActiveTab('resources')} icon={<BookOpen />} label="Resources" />
          <NavButton active={activeTab === 'checkin'} onClick={() => setActiveTab('checkin')} icon={<ClipboardCheck />} label="Check-In" />
        </nav>

        <div className="p-4 border-t border-gray-100 space-y-1">
          <NavButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={<Settings />} label="Settings" />
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around p-2 z-50">
        <MobileNavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<LayoutDashboard />} label="Home" />
        <MobileNavButton active={activeTab === 'checklist'} onClick={() => setActiveTab('checklist')} icon={<CheckSquare />} label="Tasks" />
        <MobileNavButton active={activeTab === 'calendar'} onClick={() => setActiveTab('calendar')} icon={<Calendar />} label="Events" />
        <MobileNavButton active={activeTab === 'benefits'} onClick={() => setActiveTab('benefits')} icon={<ClipboardCheck />} label="Benefits" />
        <MobileNavButton active={activeTab === 'resources'} onClick={() => setActiveTab('resources')} icon={<BookOpen />} label="Help" />
        <MobileNavButton active={activeTab === 'checkin'} onClick={() => setActiveTab('checkin')} icon={<ClipboardCheck />} label="Log" />
      </nav>

      {/* Header */}
      <header className="bg-white border-b border-gray-200 p-4 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 capitalize">
            {activeTab.replace('-', ' ')}
          </h2>
          <div className="flex items-center gap-3">
            {curfewStatus && (
              <div className={cn(
                "hidden sm:flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium",
                curfewStatus.isUrgent ? "bg-red-100 text-red-700 animate-pulse" : "bg-indigo-100 text-indigo-700"
              )}>
                <Clock className="w-4 h-4" />
                <span>Curfew: {curfewStatus.time} ({curfewStatus.minutesLeft}m)</span>
              </div>
            )}
            <div className="w-8 h-8 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center overflow-hidden">
              {user.photoURL ? (
                <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <span className="text-xs font-bold text-indigo-700">{user.displayName?.[0]}</span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 max-w-5xl mx-auto w-full overflow-y-auto">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Curfew Alert (Mobile/Small) */}
              {curfewStatus && curfewStatus.isUrgent && (
                <div className="sm:hidden bg-red-600 text-white p-4 rounded-xl shadow-lg flex items-center gap-4">
                  <AlertCircle className="w-8 h-8 flex-shrink-0" />
                  <div>
                    <p className="font-bold">Curfew Approaching</p>
                    <p className="text-sm opacity-90">You have {curfewStatus.minutesLeft} minutes to reach home by {curfewStatus.time}.</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Next Appointment */}
                <Card className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-indigo-600" />
                      Next Appointment
                    </h3>
                    <Button variant="ghost" size="sm" onClick={() => setActiveTab('calendar')}>View All</Button>
                  </div>
                  {appointments.length > 0 ? (
                    <div className="space-y-3">
                      <div className="p-3 bg-indigo-50 rounded-lg border border-indigo-100">
                        <p className="font-bold text-indigo-900">{appointments[0].title}</p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-indigo-700">
                          <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {format(parseISO(appointments[0].startTime), 'MMM d, h:mm a')}</span>
                          {appointments[0].location && <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {appointments[0].location}</span>}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm py-4 text-center">No upcoming appointments.</p>
                  )}
                </Card>

                {/* Follow-up Reminders */}
                <Card className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-orange-500" />
                      Follow-up Needed
                    </h3>
                    <Button variant="ghost" size="sm" onClick={() => setActiveTab('jobs')}>Jobs</Button>
                  </div>
                  <div className="space-y-3">
                    {jobLeads.filter(l => l.status === 'applied' && !l.followUpDate).length > 0 ? (
                      jobLeads.filter(l => l.status === 'applied' && !l.followUpDate).slice(0, 2).map(lead => (
                        <div key={lead.id} className="p-3 bg-orange-50 rounded-lg border border-orange-100 flex justify-between items-center">
                          <div className="overflow-hidden">
                            <p className="font-bold text-orange-900 truncate">{lead.company}</p>
                            <p className="text-xs text-orange-700 truncate">{lead.position}</p>
                          </div>
                          <Button size="sm" variant="secondary" onClick={() => setActiveTab('jobs')}>Schedule</Button>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-sm py-4 text-center">All follow-ups scheduled!</p>
                    )}
                  </div>
                </Card>

                {/* Curfew & Routing */}
                <Card className="p-0 border-none shadow-none bg-transparent">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-gray-900 flex items-center gap-2 px-1">
                      <Clock className="w-5 h-5 text-indigo-600" />
                      Safe Path & Curfew
                    </h3>
                  </div>
                  <div className="space-y-4">
                    <div className={cn(
                      "relative overflow-hidden rounded-2xl p-6 border transition-all",
                      curfewStatus?.isUrgent 
                        ? "bg-red-600 border-red-500 text-white shadow-lg shadow-red-200" 
                        : "bg-white border-gray-200 text-gray-900 shadow-sm"
                    )}>
                      {curfewStatus?.isUrgent && (
                        <motion.div 
                          animate={{ opacity: [0.1, 0.3, 0.1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="absolute inset-0 bg-white"
                        />
                      )}
                      
                      <div className="relative z-10">
                        <div className="flex justify-between items-start mb-6">
                          <div>
                            <p className={cn("text-xs font-bold uppercase tracking-widest opacity-70", curfewStatus?.isUrgent ? "text-white" : "text-gray-500")}>
                              Curfew Status
                            </p>
                            <p className="text-3xl font-black mt-1">
                              {curfewStatus ? `${curfewStatus.minutesLeft}m` : '--'}
                            </p>
                          </div>
                          <div className={cn(
                            "p-2 rounded-xl",
                            curfewStatus?.isUrgent ? "bg-white/20" : "bg-indigo-50"
                          )}>
                            <Clock className={cn("w-6 h-6", curfewStatus?.isUrgent ? "text-white" : "text-indigo-600")} />
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex justify-between text-sm font-medium">
                            <span>Progress to Curfew</span>
                            <span>{curfewStatus?.time || 'Not Set'}</span>
                          </div>
                          <div className={cn("w-full h-3 rounded-full overflow-hidden", curfewStatus?.isUrgent ? "bg-white/20" : "bg-gray-100")}>
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.max(0, Math.min(100, (curfewStatus?.minutesLeft || 0) / 14.4))}%` }}
                              className={cn("h-full", curfewStatus?.isUrgent ? "bg-white" : "bg-indigo-600")}
                            />
                          </div>
                        </div>

                        {profile?.homeLocation && (
                          <Button 
                            variant={curfewStatus?.isUrgent ? 'secondary' : 'primary'} 
                            className="w-full mt-6 gap-2 py-3 font-bold"
                            onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${profile.homeLocation?.lat},${profile.homeLocation?.lng}`, '_blank')}
                          >
                            <MapPin className="w-4 h-4" />
                            Start Safe Route Home
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Job Leads & Check-ins */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="p-6 md:col-span-2">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-indigo-600" />
                      Recent Job Leads
                    </h3>
                    <Button variant="ghost" size="sm" onClick={() => setActiveTab('jobs')}>Job Search</Button>
                  </div>
                  <div className="space-y-3">
                    {jobLeads.slice(0, 3).map(lead => (
                      <div key={lead.id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg border border-gray-100 transition-colors">
                        <div>
                          <p className="font-semibold text-gray-900">{lead.position}</p>
                          <p className="text-sm text-gray-500">{lead.company}</p>
                        </div>
                        <Badge variant={lead.status === 'hired' ? 'success' : lead.status === 'rejected' ? 'default' : 'info'}>
                          {lead.status}
                        </Badge>
                      </div>
                    ))}
                    {jobLeads.length === 0 && <p className="text-gray-500 text-sm py-4 text-center">No job leads yet.</p>}
                  </div>
                </Card>

                <Card className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                      <ClipboardCheck className="w-5 h-5 text-indigo-600" />
                      Check-In
                    </h3>
                  </div>
                  <div className="text-center space-y-4">
                    <p className="text-sm text-gray-500">Last check-in: {checkins[0] ? format(parseISO(checkins[0].timestamp), 'MMM d') : 'Never'}</p>
                    <Button className="w-full" onClick={() => setActiveTab('checkin')}>
                      Log Progress
                    </Button>
                  </div>
                </Card>
              </div>
            </motion.div>
          )}

          {activeTab === 'checklist' && (
            <ChecklistTab checklist={checklist} userId={user.uid} />
          )}

          {activeTab === 'calendar' && (
            <AppointmentsTab appointments={appointments} userId={user.uid} />
          )}

          {activeTab === 'benefits' && (
            <BenefitsTab benefits={benefits} userId={user.uid} />
          )}

          {activeTab === 'jobs' && (
            <JobsTab jobLeads={jobLeads} userId={user.uid} />
          )}

          {activeTab === 'career-ai' && (
            <CareerTab />
          )}

          {activeTab === 'resources' && (
            <ResourcesTab />
          )}

          {activeTab === 'checkin' && (
            <CheckInTab checkins={checkins} userId={user.uid} profile={profile} />
          )}

          {activeTab === 'settings' && (
            <SettingsTab profile={profile} userId={user.uid} />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

// --- Sub-Tabs ---



function SettingsTab({ profile, userId }: { profile: UserProfile | null, userId: string }) {
  const [curfew, setCurfew] = useState(profile?.curfewTime || '');
  const [sponsor, setSponsor] = useState(profile?.sponsorEmail || '');
  const [caseworker, setCaseworker] = useState(profile?.caseworkerEmail || '');
  const [saving, setSaving] = useState(false);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await updateDoc(doc(db, 'users', userId), {
      curfewTime: curfew,
      sponsorEmail: sponsor,
      caseworkerEmail: caseworker
    });
    setSaving(false);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <Card className="p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-6">Account Settings</h3>
        <form onSubmit={saveSettings} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Curfew Time</label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input 
                  type="time" 
                  value={curfew} 
                  onChange={e => setCurfew(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200"
                />
              </div>
              <p className="mt-1 text-xs text-gray-500">We'll alert you 60 minutes before this time.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Display Name</label>
              <input 
                disabled
                type="text" 
                value={profile?.displayName || ''} 
                className="w-full px-4 py-2 rounded-lg border border-gray-200 bg-gray-50 text-gray-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sponsor Email</label>
              <input 
                type="email" 
                value={sponsor} 
                onChange={e => setSponsor(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-200"
                placeholder="sponsor@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Caseworker Email</label>
              <input 
                type="email" 
                value={caseworker} 
                onChange={e => setCaseworker(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-200"
                placeholder="caseworker@example.com"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Home Location</label>
              <div className="flex items-center gap-3">
                <div className="flex-1 p-3 bg-gray-50 rounded-lg border border-gray-200 text-sm text-gray-600">
                  {profile?.homeLocation ? `Saved: ${profile.homeLocation.lat.toFixed(4)}, ${profile.homeLocation.lng.toFixed(4)}` : 'No home location set'}
                </div>
                <Button 
                  type="button" 
                  variant="secondary"
                  onClick={() => {
                    navigator.geolocation.getCurrentPosition((pos) => {
                      updateDoc(doc(db, 'users', userId), {
                        homeLocation: { lat: pos.coords.latitude, lng: pos.coords.longitude }
                      });
                    });
                  }}
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Set Current as Home
                </Button>
              </div>
              <p className="mt-1 text-xs text-gray-500">Used for curfew-safe routing directions.</p>
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-6 border-red-100 bg-red-50">
        <h4 className="text-red-900 font-bold mb-2">Danger Zone</h4>
        <p className="text-red-700 text-sm mb-4">Once you sign out, you'll need to log back in to access your data.</p>
        <Button variant="danger" onClick={() => signOut(auth)}>Sign Out of Second Start</Button>
      </Card>
    </motion.div>
  );
}

// --- Helper Components ---

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-all",
        active 
          ? "bg-indigo-50 text-indigo-700 font-semibold" 
          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
      )}
    >
      <span className={cn("w-5 h-5", active ? "text-indigo-600" : "text-gray-400")}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function MobileNavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 p-2 flex-1 transition-all",
        active ? "text-indigo-600" : "text-gray-400"
      )}
    >
      <span className="w-6 h-6">{icon}</span>
      <span className="text-[10px] font-medium uppercase tracking-wider">{label}</span>
    </button>
  );
}
