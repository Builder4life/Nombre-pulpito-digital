import { useState } from 'react';

export function useUpgradeModal() {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const openUpgradeModal = () => setShowUpgradeModal(true);
  const closeUpgradeModal = () => setShowUpgradeModal(false);

  return {
    showUpgradeModal,
    openUpgradeModal,
    closeUpgradeModal
  };
}
