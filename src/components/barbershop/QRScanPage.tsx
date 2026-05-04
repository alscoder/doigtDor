import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Crown, Users, Smartphone, Sparkles, Clock } from "lucide-react";
import { useState } from "react";

interface QRScanPageProps {
  error?: string;
  isSubmitting?: boolean;
  onBack: () => void;
  onScanned: (phoneNumber: string) => void;
  onVIPChoice: (isVIP: boolean) => void;
}

export function QRScanPage({
  error,
  isSubmitting = false,
  onBack,
  onScanned,
  onVIPChoice,
}: QRScanPageProps) {
  const [showPopup, setShowPopup] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneError, setPhoneError] = useState("");

  const handleContinue = () => {
    if (!phoneNumber) {
      setPhoneError("Veuillez entrer votre numéro de téléphone");
      return;
    }
    // Format malien: 8 chiffres (après l'indicatif +223)
    const cleanNumber = phoneNumber.replace(/\s/g, "");
    if (cleanNumber.length < 8) {
      setPhoneError("Numéro invalide (8 chiffres requis)");
      return;
    }
    setPhoneError("");
    const formattedNumber = `+223 ${cleanNumber}`;
    onScanned(formattedNumber);
    setShowPopup(true);
  };

  const handleChoice = (vip: boolean) => {
    setShowPopup(false);
    onVIPChoice(vip);
  };

  return (
    <div className="min-h-screen bg-background px-4 py-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="mx-auto max-w-md"
      >
        {/* Back Button */}
        <button
          onClick={onBack}
          className="mb-6 flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>Retour</span>
        </button>

        <div className="mb-8 text-center">
          <h1 className="mb-2 text-3xl font-bold">Prendre un ticket</h1>
          <p className="text-muted-foreground">
            Entrez votre numéro, puis choisissez votre type de service
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mb-6 overflow-hidden rounded-3xl border-2 border-accent/30 bg-gradient-to-br from-card via-card/80 to-muted/50 p-8"
        >
          <div className="mb-6 rounded-2xl border border-accent/20 bg-accent/10 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Bienvenue chez Doigt d'Or</h2>
                <p className="text-sm text-muted-foreground">
                  Votre ticket sera enregistré directement dans la file du salon.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-muted-foreground">
                <Smartphone className="mr-2 inline h-4 w-4" />
                Votre numéro de téléphone
              </label>
              <input
                type="tel"
                placeholder="70 12 34 56"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  setPhoneError("");
                }}
                className={`w-full rounded-xl border ${phoneError ? "border-red-500" : "border-border"} bg-muted/30 px-4 py-3 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20`}
              />
              {phoneError && (
                <p className="mt-1 text-sm text-red-500">{phoneError}</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Format: 8 chiffres (ex: 70 12 34 56)
              </p>
            </div>

            <button
              onClick={handleContinue}
              className="w-full rounded-xl bg-accent py-4 text-lg font-bold text-accent-foreground transition-all duration-200 hover:bg-accent/90 hover:shadow-lg hover:shadow-accent/30"
            >
              Continuer
            </button>
          </div>
        </motion.div>

        {error && (
          <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="rounded-2xl border border-accent/20 bg-gradient-to-br from-accent/10 to-accent/5 p-4"
        >
          <p className="text-center text-sm text-muted-foreground">
            Gardez cette page ouverte pour suivre votre position dans la file.
          </p>
        </motion.div>
      </motion.div>

      {/* Popup Modal */}
      <AnimatePresence>
        {showPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4"
            onClick={() => setShowPopup(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="w-full max-w-md overflow-hidden rounded-3xl border-2 border-accent/30 bg-background shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-br from-accent/20 to-accent/5 p-6 text-center">
                <h2 className="mb-2 text-2xl font-bold">
                  Choisissez votre file
                </h2>
                <p className="text-sm text-muted-foreground">
                  Le VIP sera validé au comptoir après paiement
                </p>
              </div>

              <div className="space-y-4 p-6">
                {/* VIP Option */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleChoice(true)}
                  disabled={isSubmitting}
                  className="group relative w-full overflow-hidden rounded-2xl border-2 border-accent bg-gradient-to-br from-accent/20 to-accent/10 p-6 text-left transition-all duration-300 hover:border-accent hover:shadow-xl hover:shadow-accent/30"
                >
                  <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-accent/20 blur-2xl" />
                  <div className="relative flex items-center gap-4">
                    <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-accent/30">
                      <Crown className="h-8 w-8 text-accent" />
                    </div>
                    <div className="flex-1">
                      <h3 className="mb-1 text-xl font-bold">Service VIP</h3>
                      <p className="text-sm text-muted-foreground">
                        Paiement au comptoir • Validation admin
                      </p>
                    </div>
                  </div>
                </motion.button>

                {/* Normal Option */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleChoice(false)}
                  disabled={isSubmitting}
                  className="group w-full overflow-hidden rounded-2xl border-2 border-border bg-gradient-to-br from-card to-card/50 p-6 text-left transition-all duration-300 hover:border-accent/50 hover:shadow-lg"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-muted/50">
                      <Users className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <h3 className="mb-1 text-xl font-bold">File normale</h3>
                      <p className="text-sm text-muted-foreground">
                        Attribution automatique • Gratuit
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        Suivi en temps réel
                      </p>
                    </div>
                  </div>
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
