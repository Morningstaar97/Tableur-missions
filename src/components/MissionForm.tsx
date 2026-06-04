/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { PlusCircle, HelpCircle, FilePlus2, AlertCircle, X } from 'lucide-react';
import { MissionType, KYCStatus, PREStatus, SinistreMission } from '../types';

interface MissionFormProps {
  collaboratorName: string;
  onAddMission: (mission: Omit<SinistreMission, 'id'>) => Promise<void>;
  onClose?: () => void;
}

export default function MissionForm({ collaboratorName, onAddMission, onClose }: MissionFormProps) {
  const [reference, setReference] = useState('');
  const [typeMission, setTypeMission] = useState<MissionType>('SAG AVEC PLANNING');
  const [raisonNonMiseEnPlace, setRaisonNonMiseEnPlace] = useState('');
  const [kyc, setKyc] = useState<KYCStatus>('Non');
  const [pre, setPre] = useState<PREStatus>('Refusé');
  const [dateSaisie, setDateSaisie] = useState(() => new Date().toISOString().split('T')[0]);
  const [inputCollaboratorName, setInputCollaboratorName] = useState(collaboratorName);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Determine if free text explanation for "raisonNonMiseEnPlace" is recommended or mandatory
  const isReasonCrucial = 
    typeMission === 'SAG AVEC PLANNING' ||
    typeMission === 'SAG SANS PLANNING' || 
    typeMission === 'GNP';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!reference.trim()) {
      setError('Veuillez saisir la référence du sinistre.');
      return;
    }

    if (!inputCollaboratorName.trim()) {
      setError('Veuillez spécifier l\'auteur de la saisie.');
      return;
    }

    if (isReasonCrucial && !raisonNonMiseEnPlace.trim()) {
      setError('La raison de non-mise en place est requise pour ce type de mission.');
      return;
    }

    setLoading(true);
    try {
      await onAddMission({
        reference: reference.trim().toUpperCase(),
        typeMission,
        raisonNonMiseEnPlace: raisonNonMiseEnPlace.trim(),
        kyc,
        pre,
        dateSaisie,
        collaborateurName: inputCollaboratorName.trim(),
      });

      // Reset form variables while keeping the current collaboratorName and today's date
      setReference('');
      setRaisonNonMiseEnPlace('');
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose?.();
      }, 800);
    } catch (err) {
      setError("Erreur lors de la création de la mission. Vérifiez l'état de la connexion.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="mission-form-container" className="rounded-md border border-gray-300 bg-white p-4 shadow-sm w-full">
      <div className="flex items-center justify-between border-b border-gray-200 pb-2 mb-3">
        <div className="flex items-center gap-2">
          <FilePlus2 className="h-4 w-4 text-blue-600" />
          <h3 className="font-sans text-[11px] font-bold uppercase tracking-wider text-slate-700">
            Saisir une nouvelle mission
          </h3>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors cursor-pointer"
            title="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Form Error */}
        {error && (
          <div className="flex items-start gap-2.5 rounded bg-rose-50 border border-rose-200 p-2.5 text-[11px] font-semibold text-rose-800">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Success */}
        {success && (
          <div className="rounded bg-emerald-50 border border-emerald-200 p-2.5 text-[11px] font-semibold text-emerald-800">
            Mission ajoutée au tableau en temps réel avec succès !
          </div>
        )}

        {/* Collaborateur Saisissant */}
        <div>
          <label htmlFor="collaborator-name-input" className="block text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-1">
            Saisi par * (Modifiable si besoin)
          </label>
          <input
            id="collaborator-name-input"
            type="text"
            placeholder="Nom du collaborateur"
            value={inputCollaboratorName}
            onChange={(e) => setInputCollaboratorName(e.target.value)}
            className="w-full rounded border border-gray-300 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50/50 outline-none transition-all focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            disabled={loading}
          />
        </div>

        {/* Claim Reference */}
        <div>
          <label htmlFor="reference-sinistre" className="block text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-1">
            Référence du Sinistre *
          </label>
          <input
            id="reference-sinistre"
            type="text"
            placeholder="Ex: SN-82941"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            className="w-full rounded border border-gray-300 px-2.5 py-1 text-xs font-mono font-medium text-slate-800 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            disabled={loading}
          />
        </div>

        {/* Mission Type Dropdown */}
        <div>
          <label htmlFor="mission-type-select" className="block text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-1">
            Type de Mission *
          </label>
          <select
            id="mission-type-select"
            value={typeMission}
            onChange={(e) => setTypeMission(e.target.value as MissionType)}
            className="w-full rounded border border-gray-300 px-2 py-1 text-xs font-semibold text-slate-800 outline-none transition-all focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white"
            disabled={loading}
          >
            <option value="SAG AVEC PLANNING">SAG AVEC PLANNING</option>
            <option value="SAG SANS PLANNING">SAG SANS PLANNING</option>
            <option value="SAD">SAD</option>
            <option value="GNP">GNP</option>
            <option value="SAD auto concrétisé">SAD auto concrétisé</option>
          </select>
        </div>

        {/* Free Text Reason (why SAD/planning not set up) */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="reason-input" className="block text-[10px] uppercase tracking-wider font-bold text-slate-500">
              Raison non-mise en place
            </label>
            {isReasonCrucial && (
              <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200/50 px-1 py-0.5 rounded">
                Requis
              </span>
            )}
          </div>
          <textarea
            id="reason-input"
            rows={2}
            placeholder="Expliquez ici pourquoi le SAD ou le planning n'a pas pu être mis en place..."
            value={raisonNonMiseEnPlace}
            onChange={(e) => setRaisonNonMiseEnPlace(e.target.value)}
            className="w-full rounded border border-gray-300 px-2.5 py-1 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            disabled={loading}
          />
        </div>

        {/* KYC & PRE options side by side */}
        <div className="grid grid-cols-2 gap-2">
          {/* KYC Status Toggle */}
          <div>
            <label htmlFor="kyc-select" className="block text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-1">
              KYC *
            </label>
            <select
              id="kyc-select"
              value={kyc}
              onChange={(e) => setKyc(e.target.value as KYCStatus)}
              className="w-full rounded border border-gray-300 px-2 py-1 text-xs font-bold text-slate-800 outline-none transition-all focus:border-blue-500 bg-white"
              disabled={loading}
            >
              <option value="Non">Non</option>
              <option value="Oui">Oui</option>
            </select>
          </div>

          {/* PRE Status Toggle */}
          <div>
            <label htmlFor="pre-select" className="block text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-1">
              PRE *
            </label>
            <select
              id="pre-select"
              value={pre}
              onChange={(e) => setPre(e.target.value as PREStatus)}
              className="w-full rounded border border-gray-300 px-2 py-1 text-xs font-bold text-slate-800 outline-none transition-all focus:border-blue-500 bg-white"
              disabled={loading}
            >
              <option value="Refusé">Refusé</option>
              <option value="Accepté">Accepté</option>
            </select>
          </div>
        </div>

        {/* Date of Entry */}
        <div>
          <label htmlFor="date-input" className="block text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-1">
            Date de Saisie *
          </label>
          <input
            id="date-input"
            type="date"
            value={dateSaisie}
            onChange={(e) => setDateSaisie(e.target.value)}
            className="w-full rounded border border-gray-300 px-2 py-1 text-xs font-mono font-semibold text-slate-800 outline-none transition-all focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white"
            disabled={loading}
          />
        </div>

        {/* Form Actions */}
        <button
          id="btn-add-mission"
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-1.5 rounded bg-blue-600 py-2 text-xs font-bold uppercase tracking-wider text-white transition-all hover:bg-blue-700 active:scale-98 disabled:opacity-50 cursor-pointer"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          {loading ? "Saisie..." : "Ajouter la Mission"}
        </button>
      </form>
    </div>
  );
}
