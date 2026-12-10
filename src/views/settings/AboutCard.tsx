import React from 'react';
import { useTranslation } from 'react-i18next';
import { Mail, Code2, Globe } from 'lucide-react';
import { APP_VERSION } from '@/core/config/constants';

const AboutCard: React.FC = () => {
    const { t } = useTranslation();

    return (
        <div className="pt-4 pb-2 text-center space-y-4">
            {/* Version & Copyright */}
            <div className="space-y-1">
                <p className="text-xs font-bold text-text-secondary tracking-wider">
                    TdyTime <span className="text-brand font-num">v{APP_VERSION}</span>
                </p>
                <p className="text-[11px] text-text-muted">
                    {t('common.copyright')}
                </p>
            </div>

            {/* Social / Contact Links */}
            <div className="flex items-center justify-center gap-6">
                <a
                    href="mailto:tdyphan@gmail.com"
                    className="flex items-center gap-1.5 text-xs text-text-secondary hover:text-brand transition-colors"
                >
                    <Mail size={14} /> <span>Email</span>
                </a>
                <a
                    href="https://github.com/rinaheart/tdytime"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs text-text-secondary hover:text-brand transition-colors"
                >
                    <Code2 size={14} /> <span>GitHub</span>
                </a>
                <a
                    href="https://time.tdy.io.vn/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs text-text-secondary hover:text-brand transition-colors"
                >
                    <Globe size={14} /> <span>Web</span>
                </a>
            </div>
        </div>
    );
};

export default React.memo(AboutCard);
