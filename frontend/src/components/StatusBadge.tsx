/**
 * StatusBadge.tsx
 * Displays the escrow lifecycle status as a colour-coded pill.
 */

import React from 'react';
import { EscrowStatus } from '../types';
import { STATUS_LABELS, STATUS_CLASSES } from '../constants';

interface Props {
  status: EscrowStatus;
}

const STATUS_ICONS: Record<number, string> = {
  0: '⏳',
  1: '💰',
  2: '✅',
  3: '🚫',
};

export function StatusBadge({ status }: Props) {
  return (
    <span className={`badge ${STATUS_CLASSES[status]}`}>
      <span>{STATUS_ICONS[status]}</span>
      {STATUS_LABELS[status]}
    </span>
  );
}
