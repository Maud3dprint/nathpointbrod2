import React, { useState } from 'react';
import { Smartphone, Download, Share, Copy, Check, X, WifiOff, Package } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  /** Compact button style for headers/bars, or studio button inside Atelier */
  variant?: 'atelier' | 'boutique';
  /** Allow opening APK guide inside Atelier even if already running in standalone mode */
  allowApkGuideWhenInstalled?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'atelier',
  allowApkGuideWhenInstalled = false,
}) => {
  const { canPromptNative, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'direct' | 'apk'>('direct');
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Hide install CTA when already installed as standalone app (unless Atelier APK guide is allowed)
  if (isInstalled && !allowApkGuideWhenInstalled) {
    return null;
  }

  const siteUrl =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://nathpointbrod.fr';

  const handleMainClick = async () => {
    if (canPromptNative && !allowApkGuideWhenInstalled) {
      await promptInstall();
      return;
    }
    setActiveTab(isInstalled ? 'apk' : 'direct');
    setModalOpen(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(siteUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      setCopiedUrl(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleMainClick}
        className={
          variant === 'boutique'
            ? 'inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FDF3C7] text-[#2D2527] border border-[#EAD48C] text-[13px] font-semibold hover:bg-[#F9E9A6] active:scale-[0.98] transition cursor-pointer'
            : 'inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FFFDF8] text-[#2D2527] border border-[#E5D8CE] text-[13px] font-semibold hover:bg-[#FFEFF4] active:scale-[0.98] transition cursor-pointer'
        }
        aria-label="Installer l'application sur téléphone ou obtenir l'APK Android"
      >
        <Smartphone className="w-4 h-4 shrink-0 text-[#C95C7E]" />
        <span>{isInstalled ? 'APK Android' : 'Appli téléphone'}</span>
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Installer Nath Point Brod sur téléphone"
        >
          <div
            className="w-full sm:max-w-[440px] max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#FFFDF8] text-[#2D2527] border border-[#EFE7DF] shadow-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-[18px] font-bold leading-snug text-[#2D2527]">
                  Installer sur téléphone
                </h3>
                <p className="text-[13px] text-[#6A5E61] mt-0.5">
                  Icône sur l&apos;écran d&apos;accueil, plein écran &amp; accès direct Atelier.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-10 h-10 rounded-full bg-[#F5EFEA] text-[#2D2527] flex items-center justify-center shrink-0 hover:bg-[#ECE2DA] cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode selector: Direct Install vs Android APK */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F4EEE8] mb-4">
              <button
                type="button"
                onClick={() => setActiveTab('direct')}
                className={`min-h-[42px] rounded-lg text-[13px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'direct'
                    ? 'bg-[#FFFDF8] text-[#2D2527] shadow-sm'
                    : 'text-[#6A5E61]'
                }`}
              >
                <Download className="w-4 h-4" />
                <span>Direct (1 clic)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('apk')}
                className={`min-h-[42px] rounded-lg text-[13px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'apk'
                    ? 'bg-[#FFFDF8] text-[#2D2527] shadow-sm'
                    : 'text-[#6A5E61]'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>Fichier .APK</span>
              </button>
            </div>

            {activeTab === 'direct' ? (
              <div className="space-y-3">
                {canPromptNative ? (
                  <div className="p-4 rounded-2xl bg-[#FFEFF4] border border-[#F6D3DF] space-y-3">
                    <p className="text-[14px] text-[#2D2527] leading-relaxed">
                      Votre téléphone est prêt ! Cliquez ci-dessous pour ajouter <strong>NathBrod</strong> sur votre écran d&apos;accueil comme une vraie application.
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        const accepted = await promptInstall();
                        if (accepted) setModalOpen(false);
                      }}
                      className="w-full min-h-[48px] rounded-xl bg-[#2D2527] text-white font-semibold text-[15px] flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Installer maintenant</span>
                    </button>
                  </div>
                ) : isIOS ? (
                  <div className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#EFE3C8] space-y-2.5 text-[14px]">
                    <p className="font-semibold text-[#2D2527]">Sur iPhone / iPad (Safari) :</p>
                    <ol className="list-decimal pl-5 space-y-1.5 text-[#514649]">
                      <li>
                        Appuyez sur le bouton <Share className="w-4 h-4 inline -mt-0.5 text-[#2D2527]" /> <strong>Partager</strong> en bas de Safari.
                      </li>
                      <li>
                        Descendez et choisissez <strong>Sur l&apos;écran d&apos;accueil</strong>.
                      </li>
                      <li>
                        Appuyez sur <strong>Ajouter</strong> : l&apos;icône <strong>NathBrod</strong> apparaît !
                      </li>
                    </ol>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#EFE3C8] space-y-2.5 text-[14px]">
                    <p className="font-semibold text-[#2D2527]">Sur Android (Chrome) :</p>
                    <ol className="list-decimal pl-5 space-y-1.5 text-[#514649]">
                      <li>
                        Ouvrez le site publié (<strong>nathpointbrod.fr</strong> ou votre lien Cloud Run) dans <strong>Chrome</strong>.
                      </li>
                      <li>
                        Appuyez sur les <strong>3 points ⋮</strong> en haut à droite de Chrome.
                      </li>
                      <li>
                        Choisissez <strong>Ajouter à l&apos;écran d&apos;accueil</strong> → <strong>Installer</strong>.
                      </li>
                    </ol>
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-[#F7F2EC] text-[13px] text-[#5B5053] leading-relaxed">
                  <strong>Astuce Atelier :</strong> une fois installée, faites un <strong>appui long</strong> sur l&apos;icône NathBrod pour ouvrir directement l&apos;<strong>Atelier</strong> !
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-[14px]">
                <div className="p-4 rounded-2xl bg-[#F7F2EC] border border-[#EAE0D6] space-y-2.5">
                  <p className="font-semibold text-[#2D2527]">
                    Générer gratuitement votre fichier .APK + clé Android (30 sec)
                  </p>
                  <p className="text-[13px] text-[#5B5053] leading-relaxed">
                    Votre application est déjà configurée aux normes PWA Android (manifest, icônes 512px et raccourci Atelier). Pour obtenir le fichier <strong>.apk</strong> prêt à installer avec sa clé de signature :
                  </p>
                  <ol className="list-decimal pl-5 space-y-1.5 text-[13px] text-[#453B3E]">
                    <li>
                      Copiez l&apos;adresse de votre site publié ci-dessous.
                    </li>
                    <li>
                      Allez sur <strong>pwabuilder.com</strong> (outil gratuit officiel Microsoft) et collez l&apos;adresse.
                    </li>
                    <li>
                      Cliquez sur <strong>Package For Stores</strong> → <strong>Android</strong> → <strong>Download Package</strong> : vous recevez le fichier <strong>.apk</strong> + la <strong>clé de signature (.keystore)</strong>.
                    </li>
                  </ol>
                </div>

                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#E5D8CE]">
                  <span className="flex-1 text-[13px] font-mono text-[#2D2527] truncate px-1">
                    {siteUrl}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="min-h-[38px] px-3 rounded-lg bg-[#2D2527] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {copiedUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedUrl ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>

                <a
                  href={`https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(siteUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[46px] rounded-xl bg-[#FDF3C7] text-[#2D2527] border border-[#EAD48C] font-semibold text-[14px] flex items-center justify-center gap-2 hover:bg-[#F9E9A6] transition"
                >
                  <Package className="w-4 h-4" />
                  <span>Ouvrir PWABuilder pour générer l&apos;APK</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-2 left-1/2 -translate-x-1/2 z-[1100] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2D2527] text-[#FFFDF8] text-[13px] font-semibold shadow-lg"
    >
      <WifiOff className="w-4 h-4 text-[#F3D617]" />
      <span>Hors connexion — mode lecture</span>
    </div>
  );
};
