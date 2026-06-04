/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserCheck, ArrowRight, ShieldCheck } from 'lucide-react';

interface LoginModalProps {
  onLogin: (name: string) => void;
}

export default function LoginModal({ onLogin }: LoginModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Veuillez saisir votre nom pour continuer.');
      return;
    }
    if (trimmed.length < 2) {
      setError('Le nom doit contenir au moins 2 caractères.');
      return;
    }
    onLogin(trimmed);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", duration: 0.5 }}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 p-6 text-white text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-700/50 border border-slate-600/50 text-emerald-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="font-sans text-xl font-bold tracking-tight">Espace Collaborateurs Sinistres</h2>
          <p className="mt-1 text-xs text-slate-300">
            Saisissez votre nom pour accéder au registre de suivi en temps réel
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="name-input" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Votre Nom / Prénom
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <UserCheck className="h-4 w-4" />
                </span>
                <input
                  id="name-input"
                  type="text"
                  placeholder="Ex. Jean Dupont"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError('');
                  }}
                  className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-slate-800 focus:ring-1 focus:ring-slate-800"
                  autoFocus
                />
              </div>
              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 text-xs font-medium text-rose-600"
                >
                  {error}
                </motion.p>
              )}
            </div>

            <button
              id="submit-login"
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-3 text-sm font-semibold text-white transition-all hover:bg-slate-800 active:scale-98 cursor-pointer"
            >
              Gagner l'accès
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6 flex justify-center border-t border-slate-100 pt-4 text-center">
            <p className="text-[11px] font-mono text-slate-400">
              Système connecté • Firestore Enterprise Database
            </p>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
