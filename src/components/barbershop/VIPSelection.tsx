import { motion } from "motion/react";
import { ArrowLeft, Crown, Scissors, Users, Clock, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/barbershop/api-client";
import type { Barber } from "@/lib/barbershop/types";

interface VIPSelectionProps {
  error?: string;
  isSubmitting?: boolean;
  onBack: () => void;
  onSelectBarber: (barberId: string) => void;
}

export function VIPSelection({
  error,
  isSubmitting = false,
  onBack,
  onSelectBarber,
}: VIPSelectionProps) {
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [loadError, setLoadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadBarbers() {
      try {
        const data = await apiRequest<{ barbers: Barber[] }>("/api/barbers");
        if (!cancelled) setBarbers(data.barbers);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Impossible de charger les coiffeurs.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadBarbers();
    return () => {
      cancelled = true;
    };
  }, []);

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

        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mb-4 flex items-center justify-center gap-2">
            <div className="rounded-full bg-accent/20 p-3">
              <Crown className="h-8 w-8 text-accent" />
            </div>
          </div>
          <h1 className="mb-2 bg-gradient-to-r from-accent via-white to-accent bg-clip-text text-3xl font-bold text-transparent">
            Service VIP
          </h1>
          <p className="text-muted-foreground">
            Choisissez votre coiffeur • Service immédiat
          </p>
        </div>

        {/* VIP Benefits Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mb-6 rounded-2xl border-2 border-accent/30 bg-gradient-to-br from-accent/10 to-accent/5 p-4"
        >
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <Zap className="mx-auto mb-1 h-5 w-5 text-accent" />
              <p className="text-xs text-muted-foreground">Immédiat</p>
            </div>
            <div>
              <Users className="mx-auto mb-1 h-5 w-5 text-accent" />
              <p className="text-xs text-muted-foreground">Choix libre</p>
            </div>
            <div>
              <Crown className="mx-auto mb-1 h-5 w-5 text-accent" />
              <p className="text-xs text-muted-foreground">Prioritaire</p>
            </div>
          </div>
        </motion.div>

        {/* Barbers List */}
        <div className="space-y-4">
          {isLoading && (
            <div className="rounded-2xl border border-border bg-card p-6 text-center text-muted-foreground">
              Chargement des coiffeurs...
            </div>
          )}
          {(loadError || error) && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {loadError || error}
            </div>
          )}
          {barbers.map((barber, index) => (
            <motion.div
              key={barber.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.2 + index * 0.1 }}
              onClick={() => {
                if (!isSubmitting) onSelectBarber(barber.id);
              }}
              className="group relative cursor-pointer overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg backdrop-blur-sm transition-all duration-300 hover:scale-[1.02] hover:border-accent/50 hover:shadow-accent/10"
            >
              <div className="flex items-center gap-4">
                {/* Profile Image */}
                <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-full ring-2 ring-accent/30">
                  {barber.image ? (
                    <img
                      src={barber.image}
                      alt={barber.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-accent/20 text-xl font-bold text-accent">
                      {barber.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                  {/* VIP Badge on Image */}
                  <div className="absolute -right-1 -top-1 rounded-full bg-accent p-1">
                    <Crown className="h-3 w-3 text-accent-foreground" />
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <h3 className="text-lg font-bold">{barber.name}</h3>
                    <div className="flex items-center gap-1 rounded-full bg-accent/20 px-2 py-0.5">
                      <span className="text-xs font-semibold text-accent">
                        ★ {barber.rating}
                      </span>
                    </div>
                  </div>
                  <p className="mb-2 text-sm text-muted-foreground">
                    <Scissors className="mr-1 inline h-3 w-3" />
                    {barber.specialty}
                  </p>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${
                        barber.status === "available"
                          ? "bg-green-500/20 text-green-400"
                          : barber.status === "break"
                            ? "bg-muted text-muted-foreground"
                          : "bg-accent/20 text-accent"
                      }`}
                    >
                      <span
                        className={`mr-1 h-1.5 w-1.5 rounded-full ${
                          barber.status === "available"
                            ? "bg-green-400"
                            : barber.status === "break"
                              ? "bg-muted-foreground"
                            : "bg-accent"
                        }`}
                      />
                      {barber.status === "available"
                        ? "Disponible"
                        : barber.status === "break"
                          ? "Pause"
                          : "Occupé"}
                    </span>
                    {barber.status === "busy" && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        Service immédiat VIP
                      </span>
                    )}
                  </div>
                </div>

                {/* Arrow */}
                <div className="flex-shrink-0 rounded-full bg-accent/10 p-2 transition-all group-hover:bg-accent group-hover:shadow-lg">
                  <svg
                    className="h-5 w-5 text-accent transition-transform group-hover:translate-x-1 group-hover:text-accent-foreground"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              </div>

              {/* Hover Effect */}
              <div className="absolute inset-0 -z-10 bg-gradient-to-r from-accent/0 via-accent/5 to-accent/0 opacity-0 transition-opacity group-hover:opacity-100" />
            </motion.div>
          ))}
        </div>

        {/* Bottom Note */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="mt-6 text-center"
        >
          <p className="text-sm text-muted-foreground">
            💎 En tant que VIP, vous serez servi immédiatement, même si votre
            coiffeur est occupé
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
