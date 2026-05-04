import { motion } from "motion/react";
import { Scissors, Ticket, Crown, Users, Zap } from "lucide-react";

interface LandingPageProps {
  onJoinQueue: (barberId: string, barberName: string) => void;
  onScanQR: () => void;
}

export function LandingPage({ onJoinQueue, onScanQR }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-background px-4 py-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="mx-auto max-w-md"
      >
        {/* Header */}
        <div className="mb-12 text-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mb-4 flex items-center justify-center gap-2"
          >
            <Scissors className="h-12 w-12 text-accent" />
            <h1 className="bg-gradient-to-r from-accent via-white to-accent bg-clip-text text-5xl font-bold tracking-tight text-transparent">
              Doigt d'Or
            </h1>
          </motion.div>
          <p className="text-lg text-muted-foreground">
            Votre salon de coiffure premium à Bamako
          </p>
        </div>

        {/* Main CTA */}
        <motion.button
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          onClick={onScanQR}
          className="mb-8 w-full overflow-hidden rounded-3xl border-2 border-accent bg-gradient-to-br from-accent/30 via-accent/20 to-accent/10 p-8 shadow-2xl transition-all duration-300 hover:scale-[1.02] hover:border-accent hover:shadow-accent/40"
        >
          <div className="relative">
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-accent/20 via-transparent to-accent/20 blur-2xl" />
            <div className="mb-4 flex justify-center">
              <div className="rounded-full bg-accent/30 p-4">
                <Ticket className="h-16 w-16 text-accent" />
              </div>
            </div>
            <h2 className="mb-2 text-2xl font-bold">Prendre un ticket</h2>
            <p className="text-sm text-muted-foreground">
              Choisissez la file normale ou demandez un service VIP
            </p>
          </div>
        </motion.button>

        {/* Service Options Info */}
        <div className="space-y-4">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="rounded-2xl border-2 border-accent/30 bg-gradient-to-br from-accent/10 to-accent/5 p-6"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-accent/30">
                <Crown className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h3 className="mb-1 text-xl font-bold">Service VIP</h3>
                <p className="mb-3 text-sm text-muted-foreground">
                  Demandez une prise en charge prioritaire
                </p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Zap className="h-4 w-4 text-accent" />
                    <span>Validation admin après paiement au comptoir</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-accent" />
                    <span>Choix libre de votre coiffeur</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Crown className="h-4 w-4 text-accent" />
                    <span>Priorité dès validation</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-6"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-muted/50">
                <Users className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <h3 className="mb-1 text-xl font-bold">File normale</h3>
                <p className="mb-3 text-sm text-muted-foreground">
                  Service standard de qualité
                </p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Zap className="h-4 w-4 text-muted-foreground" />
                    <span>Attribution automatique d'un coiffeur disponible</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>Notifications SMS, appel et push</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Crown className="h-4 w-4 text-muted-foreground" />
                    <span>Service gratuit</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom Note */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="mt-8 text-center"
        >
          <p className="text-sm text-muted-foreground">
            💡 Partez et revenez à tout moment. Nous vous notifierons quand votre tour approche.
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
