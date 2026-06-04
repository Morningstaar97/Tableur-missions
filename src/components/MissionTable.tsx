/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Trash2, 
  Check, 
  X, 
  AlertCircle, 
  Filter, 
  Download, 
  Edit3, 
  Users, 
  RefreshCcw,
  Clock,
  ChevronDown
} from 'lucide-react';
import { SinistreMission, MissionType, KYCStatus, PREStatus } from '../types';

interface MissionTableProps {
  missions: SinistreMission[];
  currentCollaboratorName: string;
  onUpdateMission: (id: string, updates: Partial<SinistreMission>) => Promise<void>;
  onDeleteMission: (id: string) => Promise<void>;
}

export default function MissionTable({ 
  missions, 
  currentCollaboratorName,
  onUpdateMission, 
  onDeleteMission 
}: MissionTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('TOUS');
  const [filterKYC, setFilterKYC] = useState<string>('TOUS');
  const [filterPRE, setFilterPRE] = useState<string>('TOUS');
  const [filterDate, setFilterDate] = useState<string>('TOUS');
  const [filterCollaborator, setFilterCollaborator] = useState<string>('TOUS');
  
  // Track which cell is currently in text-editing mode
  const [editingCell, setEditingCell] = useState<{ id: string; field: 'raisonNonMiseEnPlace' | 'reference' | 'collaborateurName' } | null>(null);
  const [editingValue, setEditingValue] = useState('');

  // Track active row hover
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);

  // Track which mission is showing deletion confirmation
  const [deletingMissionId, setDeletingMissionId] = useState<string | null>(null);

  // Sync state for individual cells (show a subtle saving indicator)
  const [savingCellId, setSavingCellId] = useState<string | null>(null);

  // Toggle state to collapse or expand advanced filters on smaller screens
  const [showFiltersTray, setShowFiltersTray] = useState(false);

  // Filter logic
  const filteredMissions = missions.filter((mission) => {
    const matchesSearch = 
      mission.reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
      mission.collaborateurName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      mission.raisonNonMiseEnPlace.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = filterType === 'TOUS' || mission.typeMission === filterType;
    const matchesKYC = filterKYC === 'TOUS' || mission.kyc === filterKYC;
    const matchesPRE = filterPRE === 'TOUS' || mission.pre === filterPRE;
    const matchesDate = filterDate === 'TOUS' || mission.dateSaisie === filterDate;
    const matchesCollaborator = filterCollaborator === 'TOUS' || mission.collaborateurName.toLowerCase().trim() === filterCollaborator.toLowerCase().trim();

    return matchesSearch && matchesType && matchesKYC && matchesPRE && matchesDate && matchesCollaborator;
  });

  // Export to CSV utility (perfectly aligns with spreadsheet feeling)
  const exportToCSV = () => {
    const headers = [
      "Référence Sinistre",
      "Type de Mission",
      "Raison Non Mise En Place / Commentaires",
      "KYC",
      "PRE",
      "Date Saisie",
      "Saisi Par"
    ];

    const rows = missions.map(m => [
      m.reference,
      m.typeMission,
      m.raisonNonMiseEnPlace.replace(/"/g, '""'),
      m.kyc,
      m.pre,
      m.dateSaisie,
      m.collaborateurName
    ]);

    const csvContent = 
      "data:text/csv;charset=utf-8,\uFEFF" + 
      [headers.join(";"), ...rows.map(r => r.map(val => `"${val}"`).join(";"))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Suivi_Sinistres_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Inline save triggers
  const startEditing = (id: string, field: 'raisonNonMiseEnPlace' | 'reference' | 'collaborateurName', initialValue: string) => {
    setEditingCell({ id, field });
    setEditingValue(initialValue);
  };

  const cancelEditing = () => {
    setEditingCell(null);
    setEditingValue('');
  };

  const saveInlineEdit = async (id: string, field: 'raisonNonMiseEnPlace' | 'reference' | 'collaborateurName') => {
    if (editingValue.trim() === '') {
      if (field === 'reference' || field === 'collaborateurName') return; // Cannot have blank reference or collaborator name
    }

    setSavingCellId(`${id}-${field}`);
    setEditingCell(null);
    try {
      await onUpdateMission(id, { [field]: editingValue.trim() });
    } catch (err) {
      console.error(err);
    } finally {
      setSavingCellId(null);
    }
  };

  // Quick toggles representing immediate spreadsheet edits
  const toggleKYC = async (id: string, current: KYCStatus) => {
    const next: KYCStatus = current === 'Oui' ? 'Non' : 'Oui';
    setSavingCellId(`${id}-kyc`);
    try {
      await onUpdateMission(id, { kyc: next });
    } catch (err) {
      console.error(err);
    } finally {
      setSavingCellId(null);
    }
  };

  const togglePRE = async (id: string, current: PREStatus) => {
    const next: PREStatus = current === 'Accepté' ? 'Refusé' : 'Accepté';
    setSavingCellId(`${id}-pre`);
    try {
      await onUpdateMission(id, { pre: next });
    } catch (err) {
      console.error(err);
    } finally {
      setSavingCellId(null);
    }
  };

  const changeMissionType = async (id: string, nextType: MissionType) => {
    setSavingCellId(`${id}-typeMission`);
    try {
      await onUpdateMission(id, { typeMission: nextType });
    } catch (err) {
      console.error(err);
    } finally {
      setSavingCellId(null);
    }
  };

  const changeDateSaisie = async (id: string, newDate: string) => {
    if (!newDate) return;
    setSavingCellId(`${id}-dateSaisie`);
    try {
      await onUpdateMission(id, { dateSaisie: newDate });
    } catch (err) {
      console.error(err);
    } finally {
      setSavingCellId(null);
    }
  };

  const uniqueCollaboratorsList = Array.from(
    new Set(missions.map((m) => m.collaborateurName?.trim()).filter(Boolean))
  ).sort();

  const activeFiltersCount = 
    (filterType !== 'TOUS' ? 1 : 0) + 
    (filterKYC !== 'TOUS' ? 1 : 0) + 
    (filterPRE !== 'TOUS' ? 1 : 0) + 
    (filterDate !== 'TOUS' ? 1 : 0) + 
    (filterCollaborator !== 'TOUS' ? 1 : 0);

  const clearAllFilters = () => {
    setFilterType('TOUS');
    setFilterKYC('TOUS');
    setFilterPRE('TOUS');
    setFilterDate('TOUS');
    setFilterCollaborator('TOUS');
    setSearchTerm('');
  };

  return (
    <div className="flex flex-col h-full rounded-md border border-gray-300 bg-white overflow-hidden shadow-sm">
      
      {/* Table search & sheet-wide controls */}
      <div className="flex flex-col p-3 border-b border-gray-300 bg-gray-50/50 gap-3">
        
        {/* Main Controls Row */}
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between w-full">
          
          {/* Rechercher search field */}
          <div className="flex flex-1 items-center gap-2 max-w-md w-full">
            <div className="relative w-full">
              <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-gray-400">
                <Search className="h-3.5 w-3.5" />
              </span>
              <input
                id="search-input"
                type="text"
                placeholder="Rechercher par sinistre, collaborateur, commentaire..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded border border-gray-300 py-1.5 pl-8 pr-3 text-xs font-semibold text-gray-800 outline-none transition-all placeholder:text-gray-400 bg-white focus:border-blue-500"
              />
            </div>
          </div>

          {/* Quick Buttons Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Filter Toggle Button */}
            <button
              id="filter-toggle-btn"
              onClick={() => setShowFiltersTray(!showFiltersTray)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer border ${
                showFiltersTray || activeFiltersCount > 0
                  ? "bg-blue-50 border-blue-300 text-blue-700 font-bold"
                  : "bg-white border-gray-300 text-gray-700 hover:bg-gray-100"
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Filtres</span>
              {activeFiltersCount > 0 && (
                <span className="flex h-4 min-w-4 bg-blue-600 text-white rounded-full items-center justify-center text-[9px] font-bold px-1 shrink-0 font-sans">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {/* Clear Filters Button (displays if any filter is active) */}
            {(activeFiltersCount > 0 || searchTerm) && (
              <button
                id="clear-filters-btn"
                onClick={clearAllFilters}
                className="flex items-center gap-1 rounded border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                title="Saisir à nouveau l'ensemble des données"
              >
                <span>Effacer</span>
              </button>
            )}

            {/* Export CSV Button */}
            <button
              id="export-csv-btn"
              onClick={exportToCSV}
              title="Exporter au format .CSV"
              className="flex items-center gap-1 rounded border border-gray-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-gray-700 transition-all hover:bg-gray-100 cursor-pointer uppercase tracking-wider font-sans whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-blue-600 shrink-0" />
              <span>Exporter CSV</span>
            </button>
          </div>
        </div>

        {/* Filters Tray (always visible on md+, collapsible on sm-) */}
        <div className={`${showFiltersTray ? 'flex' : 'hidden md:flex'} flex-wrap items-center gap-2.5 bg-white p-3 rounded border border-gray-200 shadow-xs/50`}>
          
          {/* 1. Mission Type Filter */}
          <div className="flex flex-col gap-0.5 min-w-[120px] max-w-full flex-1 sm:flex-initial">
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-0.5">Type Mission</span>
            <div className="flex items-center gap-1 bg-gray-50 border border-gray-300 rounded px-2 py-1">
              <select
                id="filter-type-select"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full text-xs font-bold text-gray-700 outline-none bg-transparent cursor-pointer font-sans"
              >
                <option value="TOUS">Tous (Type)</option>
                <option value="SAG AVEC PLANNING">SAG AVEC PLANNING</option>
                <option value="SAG SANS PLANNING">SAG SANS PLANNING</option>
                <option value="SAD">SAD</option>
                <option value="GNP">GNP</option>
                <option value="SAD auto concrétisé">SAD auto concrétisé</option>
              </select>
            </div>
          </div>

          {/* 2. KYC Filter */}
          <div className="flex flex-col gap-0.5 min-w-[100px] flex-1 sm:flex-initial">
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-0.5">KYC Status</span>
            <div className="flex items-center bg-gray-50 border border-gray-300 rounded px-2 py-1">
              <select
                id="filter-kyc-select"
                value={filterKYC}
                onChange={(e) => setFilterKYC(e.target.value)}
                className="w-full text-xs font-bold text-gray-700 outline-none bg-transparent cursor-pointer font-sans"
              >
                <option value="TOUS">Tous (KYC)</option>
                <option value="Oui">Oui</option>
                <option value="Non">Non</option>
              </select>
            </div>
          </div>

          {/* 3. PRE Filter */}
          <div className="flex flex-col gap-0.5 min-w-[100px] flex-1 sm:flex-initial">
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-0.5">PRE Status</span>
            <div className="flex items-center bg-gray-50 border border-gray-300 rounded px-2 py-1">
              <select
                id="filter-pre-select"
                value={filterPRE}
                onChange={(e) => setFilterPRE(e.target.value)}
                className="w-full text-xs font-bold text-gray-700 outline-none bg-transparent cursor-pointer font-sans"
              >
                <option value="TOUS">Tous (PRE)</option>
                <option value="Accepté">Accepté</option>
                <option value="Refusé">Refusé</option>
              </select>
            </div>
          </div>

          {/* 4. Date Filter */}
          <div className="flex flex-col gap-0.5 min-w-[130px] flex-1 sm:flex-initial">
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-0.5">Date Saisie</span>
            <div className="flex items-center bg-gray-50 border border-gray-300 rounded px-2 py-1 gap-1.5 h-[30px]">
              <input
                id="filter-date-input"
                type="date"
                value={filterDate === 'TOUS' ? '' : filterDate}
                onChange={(e) => setFilterDate(e.target.value ? e.target.value : 'TOUS')}
                className="w-full text-xs font-bold text-gray-700 outline-none bg-transparent cursor-pointer font-sans"
              />
              {filterDate !== 'TOUS' && (
                <button 
                  onClick={() => setFilterDate('TOUS')} 
                  className="text-gray-400 hover:text-gray-600 font-bold shrink-0 text-xs px-0.5 cursor-pointer"
                  title="Effacer la date"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* 5. Collaborateur Filter */}
          <div className="flex flex-col gap-0.5 min-w-[130px] max-w-full flex-1 sm:flex-initial">
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-0.5">Saisi par</span>
            <div className="flex items-center bg-gray-50 border border-gray-300 rounded px-2 py-1">
              <select
                id="filter-collaborator-select"
                value={filterCollaborator}
                onChange={(e) => setFilterCollaborator(e.target.value)}
                className="w-full text-xs font-bold text-gray-700 outline-none bg-transparent cursor-pointer font-sans"
              >
                <option value="TOUS">Tous (Auteur)</option>
                {uniqueCollaboratorsList.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
          </div>

        </div>

      </div>

      {/* Spreadsheet container with scroll */}
      <div className="flex-1 overflow-x-auto min-h-[400px]">
        <table className="w-full text-left border-collapse select-text">
          <thead>
            <tr className="border-b-2 border-gray-300 bg-gray-100 font-sans text-[10px] font-bold uppercase tracking-wider text-gray-600">
              <th className="py-2.5 px-3 border-r border-gray-300 w-36">RÉFÉRENCE SINISTRE</th>
              <th className="py-2.5 px-3 border-r border-gray-300 w-44">TYPE DE MISSION</th>
              <th className="py-2.5 px-3 border-r border-gray-300 min-w-[280px]">RAISON NON-MISE EN PLACE (TEXTE LIBRE)</th>
              <th className="py-2.5 px-2 border-r border-gray-300 text-center w-24">KYC</th>
              <th className="py-2.5 px-2 border-r border-gray-300 text-center w-24">PRE</th>
              <th className="py-2.5 px-3 border-r border-gray-300 w-36">DATE SAISIE</th>
              <th className="py-2.5 px-3 border-r border-gray-300 w-36">SAISI PAR</th>
              <th className="py-2.5 px-2 text-center w-32">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredMissions.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center bg-gray-50/50">
                  <div className="max-w-xs mx-auto text-gray-400 flex flex-col items-center">
                    <AlertCircle className="h-6 w-6 text-gray-300 mb-2" />
                    <p className="text-xs font-semibold">Aucune mission ne correspond aux critères de recherche.</p>
                  </div>
                </td>
              </tr>
            ) : (
              <AnimatePresence initial={false}>
                {filteredMissions.map((mission) => {
                  const isHovered = hoveredRowId === mission.id;
                  const isReferenceEditing = editingCell?.id === mission.id && editingCell?.field === 'reference';
                  const isRaisonEditing = editingCell?.id === mission.id && editingCell?.field === 'raisonNonMiseEnPlace';
                  const isCollaborateurEditing = editingCell?.id === mission.id && editingCell?.field === 'collaborateurName';

                  return (
                    <motion.tr
                      key={mission.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onMouseEnter={() => setHoveredRowId(mission.id)}
                      onMouseLeave={() => setHoveredRowId(null)}
                      className={`font-sans text-xs transition-colors hover:bg-blue-50/40 group ${
                        isHovered ? "bg-gray-50/50" : ""
                      }`}
                    >
                      {/* 1. Claim Reference (Click/double-click to edit) */}
                      <td className="p-2 border-r border-gray-200 font-mono font-bold text-blue-700 uppercase focus-within:ring-1 focus-within:ring-blue-500">
                        {isReferenceEditing ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value.toUpperCase())}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveInlineEdit(mission.id, 'reference');
                                if (e.key === 'Escape') cancelEditing();
                              }}
                              className="w-full bg-white border border-blue-400 rounded px-1 py-0.5 text-xs font-bold outline-none"
                              autoFocus
                            />
                            <button 
                              onClick={() => saveInlineEdit(mission.id, 'reference')} 
                              className="p-0.5 text-emerald-600 hover:bg-emerald-50 rounded shrink-0"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                            <button 
                              onClick={cancelEditing} 
                              className="p-0.5 text-rose-600 hover:bg-rose-50 rounded shrink-0"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <div 
                            onDoubleClick={() => startEditing(mission.id, 'reference', mission.reference)}
                            className="flex items-center justify-between cursor-pointer hover:bg-gray-100/70 p-0.5 rounded"
                            title="Double-cliquer pour modifier la référence"
                          >
                            <span>{mission.reference}</span>
                            <Edit3 className="h-2.5 w-2.5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity ml-1.5 shrink-0" />
                          </div>
                        )}
                      </td>

                      {/* 2. Mission Type Select dropdown directly in cell with full text wrap */}
                      <td className="p-2 border-r border-gray-200">
                        <div className={`relative rounded border border-gray-200 hover:border-gray-400 p-1.5 transition-all flex items-center justify-between min-h-[38px] ${
                          mission.typeMission === 'SAG AVEC PLANNING' ? 'text-indigo-700 bg-indigo-50/70' : 
                          mission.typeMission === 'SAG SANS PLANNING' ? 'text-amber-700 bg-amber-50/70' :
                          mission.typeMission === 'SAD' ? 'text-emerald-700 bg-emerald-50/70' :
                          mission.typeMission === 'GNP' ? 'text-rose-700 bg-rose-50/70' :
                          'text-sky-700 bg-sky-50/70'
                        }`}>
                          {/* Rich displaying wrap layer text */}
                          <span className="block whitespace-normal break-words text-[11px] font-bold tracking-tight leading-tight pr-4">
                            {mission.typeMission}
                          </span>
                          <ChevronDown className="absolute right-1 top-1/2 -translate-y-1/2 h-3.5 w-3.5 opacity-60 shrink-0 pointer-events-none" />
                          
                          {/* Transparent native select stacked on top for seamless native OS popups */}
                          <select
                            value={mission.typeMission}
                            onChange={(e) => changeMissionType(mission.id, e.target.value as MissionType)}
                            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                          >
                            <option value="SAG AVEC PLANNING">SAG AVEC PLANNING</option>
                            <option value="SAG SANS PLANNING">SAG SANS PLANNING</option>
                            <option value="SAD">SAD</option>
                            <option value="GNP">GNP</option>
                            <option value="SAD auto concrétisé">SAD auto concrétisé</option>
                          </select>
                        </div>
                      </td>

                      {/* 3. Reason free text (Click / double click to edit, behaves exactly like a spreadsheet cell) */}
                      <td className="p-2 border-r border-gray-200 align-middle">
                        {isRaisonEditing ? (
                          <div className="flex gap-1 items-start">
                            <textarea
                              rows={1}
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  saveInlineEdit(mission.id, 'raisonNonMiseEnPlace');
                                }
                                if (e.key === 'Escape') cancelEditing();
                              }}
                              className="flex-1 bg-white border border-blue-400 rounded p-1 text-xs font-normal outline-none focus:ring-1 focus:ring-blue-400"
                              autoFocus
                            />
                            <div className="flex flex-col gap-0.5 shrink-0">
                              <button 
                                onClick={() => saveInlineEdit(mission.id, 'raisonNonMiseEnPlace')} 
                                className="p-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded"
                                title="Sauvegarder"
                              >
                                <Check className="h-3 w-3" />
                              </button>
                              <button 
                                onClick={cancelEditing} 
                                className="p-0.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded"
                                title="Annuler"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div 
                            onDoubleClick={() => startEditing(mission.id, 'raisonNonMiseEnPlace', mission.raisonNonMiseEnPlace)}
                            className="flex items-start justify-between min-h-[20px] cursor-pointer hover:bg-gray-100/70 p-0.5 rounded gap-2"
                            title="Double-cliquer pour éditer la raison / commentaire"
                          >
                            <span className={mission.raisonNonMiseEnPlace ? "text-gray-700" : "text-gray-300 italic font-light"}>
                              {mission.raisonNonMiseEnPlace || "Saisir un commentaire libre (ex: motif de non mise en place)..."}
                            </span>
                            <Edit3 className="h-2.5 w-2.5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity mt-0.5 shrink-0" />
                          </div>
                        )}
                      </td>

                      {/* 4. KYC Status (Instant clickable toggle like checkbox) */}
                      <td className="p-2 border-r border-gray-200 text-center">
                        <button
                          id={`toggle-kyc-${mission.id}`}
                          onClick={() => toggleKYC(mission.id, mission.kyc)}
                          className={`inline-block text-[10px] uppercase font-bold px-2 py-0.5 rounded text-center min-w-[54px] border transition-all cursor-pointer ${
                            mission.kyc === 'Oui' 
                              ? 'bg-green-100 text-green-700 border-green-200 hover:bg-green-200' 
                              : 'bg-red-100 text-red-700 border-red-200 hover:bg-red-200'
                          }`}
                          title={`Cliquez pour basculer le KYC`}
                        >
                          {mission.kyc}
                        </button>
                      </td>

                      {/* 5. PRE Status (Instant clickable toggle) */}
                      <td className="p-2 border-r border-gray-200 text-center">
                        <button
                          id={`toggle-pre-${mission.id}`}
                          onClick={() => togglePRE(mission.id, mission.pre)}
                          className={`inline-block text-[10px] uppercase font-bold px-1.5 py-0.5 rounded text-center min-w-[70px] border transition-all cursor-pointer ${
                            mission.pre === 'Accepté' 
                              ? 'bg-green-100 text-green-700 border-green-200 hover:bg-green-200' 
                              : 'bg-red-100 text-red-700 border-red-200 hover:bg-red-200'
                          }`}
                          title={`Cliquez pour basculer la PRE`}
                        >
                          {mission.pre}
                        </button>
                      </td>

                      {/* 6. Date of entry (Inline date picker) */}
                      <td className="p-2 border-r border-gray-200 text-gray-600 font-mono">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-gray-400 shrink-0" />
                          <input
                            type="date"
                            value={mission.dateSaisie}
                            onChange={(e) => changeDateSaisie(mission.id, e.target.value)}
                            className="bg-transparent border border-transparent hover:border-gray-300 rounded px-1 py-0.5 text-xs font-semibold text-gray-700 cursor-pointer outline-none focus:bg-white focus:border-gray-400"
                          />
                        </div>
                      </td>

                      {/* 7. Entered By (Collaborateur - Click/double-click to edit) */}
                      <td className="p-2 border-r border-gray-200 font-medium text-gray-600 focus-within:ring-1 focus-within:ring-blue-55">
                        {isCollaborateurEditing ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveInlineEdit(mission.id, 'collaborateurName');
                                if (e.key === 'Escape') cancelEditing();
                              }}
                              className="w-full bg-white border border-blue-400 rounded px-1.5 py-0.5 text-xs font-bold outline-none"
                              autoFocus
                            />
                            <button 
                              onClick={() => saveInlineEdit(mission.id, 'collaborateurName')} 
                              className="p-0.5 text-emerald-600 hover:bg-emerald-50 rounded shrink-0"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                            <button 
                              onClick={cancelEditing} 
                              className="p-0.5 text-rose-600 hover:bg-rose-50 rounded shrink-0"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <div 
                            onDoubleClick={() => startEditing(mission.id, 'collaborateurName', mission.collaborateurName)}
                            className="flex items-center justify-between cursor-pointer hover:bg-gray-100/70 p-0.5 rounded gap-1"
                            title="Double-cliquer pour modifier le nom du collaborateur"
                          >
                            <div className="flex items-center gap-1.5 truncate">
                              <div className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700 uppercase">
                                {mission.collaborateurName ? mission.collaborateurName.substring(0, 2).toUpperCase() : '??'}
                              </div>
                              <span className="truncate max-w-[130px] font-semibold text-gray-700" title={mission.collaborateurName}>
                                {mission.collaborateurName}
                              </span>
                            </div>
                            <Edit3 className="h-2.5 w-2.5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                          </div>
                        )}
                      </td>

                      {/* 8. Delete / Actions row */}
                      <td className="p-1.5 px-3 text-center align-middle">
                        {deletingMissionId === mission.id ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={async () => {
                                try {
                                  await onDeleteMission(mission.id);
                                } catch (err) {
                                  console.error(err);
                                } finally {
                                  setDeletingMissionId(null);
                                }
                              }}
                              className="inline-flex items-center justify-center px-2 py-1 text-[10px] font-bold text-white bg-red-600 hover:bg-red-700 rounded shadow-xs transition-colors cursor-pointer font-sans"
                              title="Confirmer la suppression"
                            >
                              Oui
                            </button>
                            <button
                              onClick={() => setDeletingMissionId(null)}
                              className="inline-flex items-center justify-center px-1.5 py-1 text-[10px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded transition-colors cursor-pointer font-sans"
                              title="Annuler"
                            >
                              Non
                            </button>
                          </div>
                        ) : (
                          <button
                            id={`delete-btn-${mission.id}`}
                            onClick={() => {
                              setDeletingMissionId(mission.id);
                            }}
                            className="inline-flex items-center justify-center p-1.5 text-red-600 bg-red-50 hover:bg-red-100 hover:text-red-700 border border-red-200 hover:border-red-300 rounded shadow-sm transition-all cursor-pointer"
                            title="Supprimer cette mission"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            )}
          </tbody>
        </table>
      </div>

      {/* Spreadsheet footer */}
      <div className="p-2 border-t border-gray-300 bg-gray-100 font-mono text-[10px] text-gray-500 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="font-bold">{filteredMissions.length} ligne(s) affichée(s)</span>
        </div>
      </div>
    </div>
  );
}
