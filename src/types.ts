/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MissionType = 
  | 'SAG AVEC PLANNING' 
  | 'SAG SANS PLANNING' 
  | 'SAD' 
  | 'GNP' 
  | 'SAD auto concrétisé';

export type KYCStatus = 'Oui' | 'Non';
export type PREStatus = 'Accepté' | 'Refusé';

export interface SinistreMission {
  id: string;
  reference: string;
  typeMission: MissionType;
  raisonNonMiseEnPlace: string;
  kyc: KYCStatus;
  pre: PREStatus;
  dateSaisie: string; // Format YYYY-MM-DD
  collaborateurName: string;
  quiAMissionne?: string; // Nom de la personne qui a missionné
  createdAt?: any;
  updatedAt?: any;
}

export interface Collaborator {
  name: string;
  joinedAt: string;
}
