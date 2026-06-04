# Security Specification - SinistreSheet

## 1. Data Invariants

- **Claim Reference (`reference`)**: Must be a non-empty string.
- **Mission Type (`typeMission`)**: Must be one of: `SAG AVEC PLANNING`, `SAG SANS PLANNING`, `SAD`, `GNP`, or `SAD auto concrétisé`.
- **KYC**: Must be exactly `"Oui"` or `"Non"`.
- **PRE**: Must be exactly `"Accepté"` or `"Refusé"`.
- **Collaborator (`collaborateurName`)**: Must be a non-empty string provided by the colleague.
- **Date Saisie (`dateSaisie`)**: Must be a non-empty string representation of a date.

## 2. Dirty Dozen Payloads blocked by Schema

The security rules block invalid inputs like missing fields, wrong types, or unknown mission styles (e.g., trying to set extra fields or unauthorized types).

## 3. Deployment Rules

We enforce structure on all Firestore writes to keep our real-time sheet clean and unpoisoned.
