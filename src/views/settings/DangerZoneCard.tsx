import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2, AlertTriangle } from 'lucide-react';
import { ConfirmModal } from '@/ui/primitives/ConfirmModal';

interface DangerZoneCardProps {
    onResetAll: () => void;
}

const DangerZoneCard: React.FC<DangerZoneCardProps> = ({ onResetAll }) => {
    const { t } = useTranslation();
    const [showConfirm, setShowConfirm] = useState(false);

    return (
        <>
            <div className="rounded-container border border-border bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-control bg-danger-subtle flex items-center justify-center text-danger shrink-0 mt-0.5 sm:mt-0">
                        <AlertTriangle size={18} />
                    </div>
                    <div>
                        <h2 className="text-sm font-bold text-danger">
                            {t('settings.dangerZone.title')}
                        </h2>
                        <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
                            {t('settings.dangerZone.description')}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setShowConfirm(true)}
                    className="min-h-[40px] px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-control transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                    <Trash2 size={14} /> {t('settings.dangerZone.resetButton', 'Reset Ứng dụng')}
                </button>
            </div>

            <ConfirmModal
                isOpen={showConfirm}
                title={t('settings.dangerZone.title')}
                message={t('settings.dangerZone.confirmReset')}
                confirmText={t('settings.dangerZone.confirmButton', 'Xác nhận xóa?')}
                cancelText={t('common.cancel')}
                type="danger"
                onConfirm={() => {
                    setShowConfirm(false);
                    onResetAll();
                }}
                onCancel={() => setShowConfirm(false)}
            />
        </>
    );
};

export default React.memo(DangerZoneCard);
