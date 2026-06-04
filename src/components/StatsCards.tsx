/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { FileText, CalendarCheck2, ToggleLeft, Award, HelpCircle } from 'lucide-react';
import { SinistreMission } from '../types';

interface StatsCardsProps {
  missions: SinistreMission[];
}

export default function StatsCards({ missions }: StatsCardsProps) {
  const total = missions.length;

  // Mission types
  const countSAGWithPlan = missions.filter(m => m.typeMission === 'SAG AVEC PLANNING').length;
  const countSAGNoPlan = missions.filter(m => m.typeMission === 'SAG SANS PLANNING').length;
  const countSAD = missions.filter(m => m.typeMission === 'SAD').length;
  const countGNP = missions.filter(m => m.typeMission === 'GNP').length;
  const countSADAuto = missions.filter(m => m.typeMission === 'SAD auto concrétisé').length;

  // KYC and PRE
  const kycCount = missions.filter(m => m.kyc === 'Oui').length;
  const preCount = missions.filter(m => m.pre === 'Accepté').length;

  // Calculate percentage ratios
  const ratioSADAuto = total > 0 ? Math.round((countSADAuto / total) * 100) : 0;
  const ratioKYC = total > 0 ? Math.round((kycCount / total) * 100) : 0;
  const ratioPRE = total > 0 ? Math.round((preCount / total) * 100) : 0;

  const cards = [
    {
      id: "stats-total",
      title: "Total Missions",
      value: total,
      subtitle: "saisies réelles",
      icon: FileText,
      color: "text-slate-900"
    },
    {
      id: "stats-kyc",
      title: "Conformité KYC",
      value: `${kycCount} / ${total}`,
      subtitle: `${ratioKYC}% Validés (Oui)`,
      icon: ToggleLeft,
      color: "text-amber-950"
    },
    {
      id: "stats-pre",
      title: "PRE Acceptés",
      value: `${preCount} / ${total}`,
      subtitle: `${ratioPRE}% d'acceptation`,
      icon: Award,
      color: "text-sky-950"
    }
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-3 mb-4">
      {cards.map((card, i) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: i * 0.03 }}
            className={`rounded-md border border-gray-300 p-3 shadow-sm transition-all hover:border-blue-500 bg-white ${card.color}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-wider uppercase text-gray-500">
                {card.title}
              </span>
              <Icon className="h-4 w-4 text-blue-500 shrink-0 opacity-80" />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-xl font-bold tracking-tight text-gray-900">
                {card.value}
              </span>
              <p className="text-[10px] text-gray-500 truncate">
                {card.subtitle}
              </p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
