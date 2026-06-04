/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileSpreadsheet, 
  LogOut, 
  User, 
  HelpCircle, 
  AlertCircle,
  TrendingUp,
  Flame,
  UserCheck,
  PlusCircle
} from 'lucide-react';
import { SinistreMission } from './types';
import { 
  subscribeMissions, 
  createMission, 
  updateMission, 
  deleteMission,
  publishPresence,
  removePresence,
  subscribePresences
} from './firebase';
import LoginModal from './components/LoginModal';
import StatsCards from './components/StatsCards';
import MissionForm from './components/MissionForm';
import MissionTable from './components/MissionTable';

const COLLABORATOR_STORAGE_KEY = 'sinistresheet_collaborator';

export default function App() {
  const [collaboratorName, setCollaboratorName] = useState<string | null>(() => {
    return localStorage.getItem(COLLABORATOR_STORAGE_KEY);
  });
  
  const [missions, setMissions] = useState<SinistreMission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Real-time active collaborators logic
  const [activeUsers, setActiveUsers] = useState<Array<{ sessionId: string; name: string; lastActive: number }>>([]);
  const sessionIdRef = useRef<string>(
    Math.random().toString(36).substring(2, 15) + Date.now().toString(36)
  );

  // Sync collaborator presence status
  useEffect(() => {
    if (!collaboratorName) {
      setActiveUsers([]);
      return;
    }

    const sessionId = sessionIdRef.current;
    
    // Publish initial presence
    publishPresence(sessionId, collaboratorName);

    // Keep presence alive every 20 seconds
    const presenceInterval = setInterval(() => {
      publishPresence(sessionId, collaboratorName);
    }, 20000);

    // Subscribe to all connected users
    const unsubscribePresences = subscribePresences(
      (list) => {
        setActiveUsers(list);
      },
      (err) => {
        console.error("Presence sync error:", err);
      }
    );

    // Tab exit cleanup
    const handleBeforeUnload = () => {
      removePresence(sessionId);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(presenceInterval);
      unsubscribePresences();
      window.removeEventListener('beforeunload', handleBeforeUnload);
      removePresence(sessionId);
    };
  }, [collaboratorName]);

  // Sync state with LocalStorage
  const handleLogin = (name: string) => {
    localStorage.setItem(COLLABORATOR_STORAGE_KEY, name);
    setCollaboratorName(name);
  };

  const handleLogout = () => {
    removePresence(sessionIdRef.current);
    localStorage.removeItem(COLLABORATOR_STORAGE_KEY);
    setCollaboratorName(null);
  };

  // Subscribe to real-time additions/modifications once access is granted
  useEffect(() => {
    if (!collaboratorName) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeMissions(
      (data) => {
        setMissions(data);
        setLoading(false);
      },
      (err) => {
        setError("Erreur de connexion en temps réel avec la base de données.");
        setLoading(false);
      }
    );

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [collaboratorName]);

  // Operations proxy
  const handleAddMission = async (newMission: Omit<SinistreMission, 'id'>) => {
    await createMission(newMission);
  };

  const handleUpdateMission = async (id: string, updates: Partial<SinistreMission>) => {
    await updateMission(id, updates);
  };

  const handleDeleteMission = async (id: string) => {
    await deleteMission(id);
  };

  // If colaborador name is not entered yet, show the sign-in modal
  if (!collaboratorName) {
    return <LoginModal onLogin={handleLogin} />;
  }

  // Filter active and unique users
  const liveUsers = activeUsers.filter(u => Date.now() - u.lastActive < 120000);
  const uniqueUsers: Array<{ sessionId: string; name: string; lastActive: number }> = [];
  const namesSeen = new Set<string>();
  for (const user of liveUsers) {
    const norm = user.name.toLowerCase().trim();
    if (!namesSeen.has(norm)) {
      namesSeen.add(norm);
      uniqueUsers.push(user);
    }
  }

  return (
    <div className="min-h-screen bg-[#E5E7EB] flex flex-col antialiased selection:bg-blue-600/15">
      
      {/* Upper Navigation Bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between px-6 py-3 bg-[#1E293B] text-white shadow-md border-b border-slate-800">
        
        {/* Left side Logo / Title */}
        <div className="flex items-center gap-3">
          <div className="bg-blue-500 p-2 rounded-lg text-white">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-sans text-base font-bold leading-none tracking-tight uppercase text-white">
              Gestionnaire de Sinistres v2.4
            </h1>
            <p className="text-[10px] text-blue-300 font-mono uppercase tracking-widest opacity-80 mt-1">
              Flux de données collaboratif en temps réel
            </p>
          </div>
        </div>

        {/* Real-time Presence Indicator */}
        <div className="hidden md:flex items-center gap-2.5 bg-slate-800/60 border border-slate-700/60 rounded-full px-3.5 py-1.5 shrink-0 max-w-xs xl:max-w-md">
          <div className="relative flex items-center">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </div>
          <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider whitespace-nowrap">
            Collaborateurs actifs ({uniqueUsers.length}) :
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-[120px] md:max-w-[200px] scrollbar-none py-0.5">
            {uniqueUsers.map((user) => (
              <span 
                key={user.sessionId}
                title={`${user.name} est connecté(e)`}
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${
                  user.name.toLowerCase().trim() === collaboratorName.toLowerCase().trim()
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30' 
                    : 'bg-emerald-500/10 text-emerald-300 border border-emerald-400/20'
                } text-[10px] font-semibold uppercase shrink-0`}
              >
                <span className={`h-1.5 w-1.5 ${user.name.toLowerCase().trim() === collaboratorName.toLowerCase().trim() ? 'bg-blue-400 font-bold' : 'bg-green-400'} rounded-full`} />
                {user.name} {user.name.toLowerCase().trim() === collaboratorName.toLowerCase().trim() && '(Vous)'}
              </span>
            ))}
          </div>
        </div>

        {/* Right side Profile info & logout */}
        <div className="flex items-center gap-4">
          <div className="hidden md:flex flex-col text-right mr-2">
            <span className="block text-[10px] font-semibold opacity-70 italic text-slate-300">
              Connecté en tant que :
            </span>
            <span className="text-sm font-bold text-blue-400">
              {collaboratorName}
            </span>
          </div>

          {/* Profile Avatar / logout trigger */}
          <div className="flex items-center gap-3 border-l border-slate-700 pl-4">
            <div className="w-10 h-10 rounded-full bg-blue-600 border-2 border-white/20 flex items-center justify-center text-xs font-bold text-white uppercase">
              {collaboratorName.substring(0, 2).toUpperCase()}
            </div>
            <button
              id="btn-logout"
              onClick={handleLogout}
              title="Changer de collaborateur"
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

      </header>

      {/* Sub-Header / Dashboard Controls */}
      <nav className="flex items-center justify-between bg-white px-6 py-2.5 border-b border-gray-300">
        <div className="flex items-center gap-3">
          <button
            id="btn-open-form"
            onClick={() => setIsFormOpen(true)}
            className="flex items-center gap-1.5 px-4  py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded shadow-xs uppercase tracking-wider cursor-pointer transition-all active:scale-95"
          >
            <PlusCircle className="h-4 w-4" />
            Nouvelle Saisie
          </button>
          <span className="hidden sm:inline text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">
            SUIVI DES MISSIONS SINISTRES
          </span>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center text-[11px] font-mono text-gray-500">
            <span className="mr-2">SYNC STATUS:</span>
            <span className="flex h-2 w-2 rounded-full bg-green-500 mr-2 animate-pulse"></span> 
            <span className="text-green-600 font-bold uppercase">OPÉRATIONNEL</span>
          </div>
        </div>
      </nav>

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Error notification banner */}
        {error && (
          <div className="flex items-center justify-between p-4 bg-rose-50 border border-rose-100 rounded-xl text-xs font-semibold text-rose-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4.5 w-4.5 shrink-0" />
              <span>{error} (Veuillez recharger la page ou reconnecter le client).</span>
            </div>
          </div>
        )}

        {/* Dynamic counter metrics */}
        <StatsCards missions={missions} />

        {/* Dashboard Main Full-Width Section */}
        <div className="w-full">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
              <span className="mt-3 text-xs font-semibold text-slate-500">
                Chargement des données en temps réel...
              </span>
            </div>
          ) : (
            <MissionTable
              missions={missions}
              currentCollaboratorName={collaboratorName}
              onUpdateMission={handleUpdateMission}
              onDeleteMission={handleDeleteMission}
            />
          )}
        </div>

      </main>

      {/* Modal popup for adding a new mission */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="relative w-full max-w-md shadow-2xl rounded-md bg-white border border-gray-300 overflow-hidden"
            >
              <MissionForm 
                collaboratorName={collaboratorName} 
                onAddMission={handleAddMission} 
                onClose={() => setIsFormOpen(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Corporate Page Line */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-center text-[11px] font-mono text-slate-400">
        <p>© 2026 SinistreSheet • Console d'administration de Sinistres • Sécurisé par Cloud Firestore</p>
      </footer>

    </div>
  );
}
