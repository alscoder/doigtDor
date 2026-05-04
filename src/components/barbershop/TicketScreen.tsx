import { motion } from "motion/react";
import {
  ArrowLeft,
  Users,
  Clock,
  Share2,
  X,
  CheckCircle,
  Crown,
  Bell,
  Phone,
  MessageSquare,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { apiRequest } from "@/lib/barbershop/api-client";
import {
  requestNotificationPermission,
  triggerLocalAlert,
} from "@/lib/barbershop/notifications";
import type { TicketDetails } from "@/lib/barbershop/types";

interface TicketScreenProps {
  ticketId: string;
  initialTicket: TicketDetails;
  onBack: () => void;
  onCancel: () => void;
}

export function TicketScreen({
  ticketId,
  initialTicket,
  onBack,
  onCancel,
}: TicketScreenProps) {
  const [ticket, setTicket] = useState(initialTicket);
  const [error, setError] = useState("");
  const [showNotification, setShowNotification] = useState(false);
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const previousTicketRef = useRef(initialTicket);

  useEffect(() => {
    setAlertsEnabled(localStorage.getItem("doigtdor-client-alerts") === "enabled");
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function refreshTicket() {
      try {
        const data = await apiRequest<{ ticket: TicketDetails }>(`/api/tickets/${ticketId}`);
        if (!cancelled) {
          setTicket(data.ticket);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Impossible de mettre le ticket à jour.");
        }
      }
    }

    void refreshTicket();
    const interval = window.setInterval(refreshTicket, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [ticketId]);

  useEffect(() => {
    if (ticket.notificationSentAt) {
      setShowNotification(true);
      if (alertsEnabled) {
        triggerLocalAlert({
          title: "Doigt d'Or - votre tour approche",
          body: `Plus que ${ticket.peopleAhead} personne(s) avant vous. Rendez-vous au salon!`,
          tag: `ticket-${ticket.id}-near`,
        });
      }
      const timeout = window.setTimeout(() => setShowNotification(false), 5000);
      return () => window.clearTimeout(timeout);
    }
  }, [alertsEnabled, ticket.id, ticket.notificationSentAt, ticket.peopleAhead]);

  useEffect(() => {
    const previousTicket = previousTicketRef.current;
    previousTicketRef.current = ticket;

    if (previousTicket.id !== ticket.id || !alertsEnabled) return;

    if (previousTicket.status === "vip_pending" && ticket.status === "waiting") {
      triggerLocalAlert({
        title: "Doigt d'Or - VIP validé",
        body: `${ticket.ticketNumber} est maintenant dans la file VIP.`,
        tag: `ticket-${ticket.id}-vip-approved`,
      });
      return;
    }

    if (previousTicket.status !== "serving" && ticket.status === "serving") {
      triggerLocalAlert({
        title: "Doigt d'Or - c'est votre tour",
        body: `${ticket.ticketNumber}, présentez-vous au coiffeur.`,
        tag: `ticket-${ticket.id}-serving`,
        tone: "urgent",
      });
      setShowNotification(true);
      return;
    }

    if (
      ticket.status === "waiting" &&
      ticket.peopleAhead > 0 &&
      ticket.peopleAhead <= 2 &&
      previousTicket.peopleAhead !== ticket.peopleAhead
    ) {
      triggerLocalAlert({
        title: "Doigt d'Or - préparez-vous",
        body: `Plus que ${ticket.peopleAhead} personne(s) avant ${ticket.ticketNumber}.`,
        tag: `ticket-${ticket.id}-${ticket.peopleAhead}`,
      });
      setShowNotification(true);
    }
  }, [alertsEnabled, ticket]);

  const handleEnableAlerts = async () => {
    await requestNotificationPermission();
    localStorage.setItem("doigtdor-client-alerts", "enabled");
    setAlertsEnabled(true);
    triggerLocalAlert({
      title: "Doigt d'Or - alertes activées",
      body: "Ce téléphone vibrera quand votre tour approche.",
      tag: "client-alerts-enabled",
    });
  };

  const progress = ticket.status === "serving" ? 100 : Math.max(0, 100 - ticket.peopleAhead * 20);
  const isVipPending = ticket.status === "vip_pending";

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Mon ticket Doigt d'Or",
          text: `Je suis le ticket ${ticket.ticketNumber} dans la file de ${ticket.barberName} chez Doigt d'Or`,
        });
      } catch (err) {
        console.log("Share cancelled");
      }
    }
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

        {/* Ticket Number Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="relative mb-6 overflow-hidden rounded-3xl border-2 border-accent/30 bg-gradient-to-br from-card via-card/80 to-muted/50 p-8 shadow-2xl"
        >
          <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-accent/10 blur-3xl" />
          <div className="absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-accent/5 blur-3xl" />

          <div className="relative text-center">
            <p className="mb-2 text-sm uppercase tracking-wider text-muted-foreground">
              Votre ticket
            </p>
            <motion.h1
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mb-4 bg-gradient-to-r from-accent via-white to-accent bg-clip-text text-7xl font-bold tracking-tight text-transparent"
            >
              {ticket.ticketNumber}
            </motion.h1>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-2">
              <CheckCircle className="h-4 w-4 text-accent" />
              <p className="text-sm font-medium text-foreground">
                Vous êtes dans la file de {ticket.barberName}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Status Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mb-6 rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-6 shadow-lg backdrop-blur-sm"
        >
          <div className="space-y-4">
            {isVipPending && (
              <div className="rounded-xl border border-accent/30 bg-accent/10 p-4">
                <div className="mb-1 flex items-center gap-2 font-bold text-accent">
                  <Crown className="h-5 w-5" />
                  VIP en attente de validation
                </div>
                <p className="text-sm text-muted-foreground">
                  Passez au comptoir pour payer. L'admin validera votre ticket VIP après paiement.
                </p>
              </div>
            )}

            {/* Now Serving */}
            <div className="flex items-center justify-between border-b border-border pb-4">
              <span className="text-sm text-muted-foreground">
                En cours
              </span>
              <span className="text-2xl font-bold text-accent">
                {ticket.currentServing}
              </span>
            </div>

            {/* People Ahead */}
            <div className="flex items-center justify-between border-b border-border pb-4">
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4" />
                Personnes avant vous
              </span>
              <span className="text-2xl font-bold">
                {isVipPending ? (
                  <span className="text-accent">Validation requise</span>
                ) : ticket.peopleAhead === 0 ? (
                  <span className="text-accent">
                    {ticket.status === "serving" ? "C'est votre tour !" : "0"}
                  </span>
                ) : (
                  ticket.peopleAhead
                )}
              </span>
            </div>

            {/* Estimated Wait */}
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                Temps d'attente estimé
              </span>
              <span className="text-2xl font-bold">
                {isVipPending ? (
                  <span className="text-accent">Comptoir</span>
                ) : ticket.estimatedWait === 0 ? (
                  <span className="text-accent">Prêt !</span>
                ) : (
                  `${ticket.estimatedWait} min`
                )}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="pt-2">
              <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                <span>Progression de la file</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5 }}
                  className="h-full rounded-full bg-gradient-to-r from-accent to-accent/70"
                />
              </div>
            </div>
          </div>
        </motion.div>

        {error && (
          <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mb-6 flex gap-3"
        >
          <button
            onClick={handleShare}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-border bg-transparent px-6 py-3 font-semibold transition-all duration-200 hover:border-accent hover:bg-accent/10"
          >
            <Share2 className="h-4 w-4" />
            Partager
          </button>
          <button
            onClick={onCancel}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-destructive/30 bg-transparent px-6 py-3 font-semibold text-destructive transition-all duration-200 hover:border-destructive hover:bg-destructive/10"
          >
            <X className="h-4 w-4" />
            Annuler
          </button>
        </motion.div>

        {/* Notification Alert */}
        {showNotification && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-6 overflow-hidden rounded-2xl border-2 border-accent bg-gradient-to-r from-accent/20 to-accent/10 p-4 shadow-lg"
          >
            <div className="flex items-start gap-3">
              <Bell className="h-6 w-6 flex-shrink-0 animate-pulse text-accent" />
              <div className="flex-1">
                <h3 className="mb-1 font-bold text-foreground">
                  Alerte enregistrée
                </h3>
                <p className="mb-3 text-sm text-muted-foreground">
                  Votre tour approche. Le backend a marqué ce ticket comme prioritaire à notifier.
                </p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 rounded-lg bg-background/50 px-3 py-2">
                    <Bell className="h-4 w-4 text-accent" />
                    <span className="text-sm">Notification navigateur</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-background/50 px-3 py-2">
                    <MessageSquare className="h-4 w-4 text-accent" />
                    <span className="text-sm">Numéro client : {ticket.phoneNumber}</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-background/50 px-3 py-2">
                    <Phone className="h-4 w-4 text-accent" />
                    <span className="text-sm">Ticket suivi en temps réel</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* VIP Badge */}
        {ticket.isVip && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="mb-6 overflow-hidden rounded-2xl border-2 border-accent bg-gradient-to-r from-accent/30 to-accent/10 p-6 text-center shadow-xl"
          >
            <Crown className="mx-auto mb-2 h-12 w-12 text-accent" />
            <h3 className="mb-1 text-xl font-bold">Statut VIP Actif</h3>
            <p className="text-sm text-muted-foreground">
              Vous serez servi immédiatement, sans temps d'attente
            </p>
          </motion.div>
        )}

        {/* Notifications Info */}
        {ticket.phoneNumber && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="mb-6 rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg backdrop-blur-sm"
          >
            <div className="flex items-start gap-3">
              <Bell className="h-5 w-5 flex-shrink-0 text-accent" />
              <div>
                <h4 className="mb-1 font-semibold">
                  Alertes client {alertsEnabled ? "activées" : "désactivées"}
                </h4>
                <p className="text-sm text-muted-foreground">
                  Ce téléphone peut vibrer et sonner quand votre tour approche.
                </p>
                <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <div className="h-1 w-1 rounded-full bg-accent" />
                    Notification navigateur si autorisée
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="h-1 w-1 rounded-full bg-accent" />
                    Numéro {ticket.phoneNumber}
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="h-1 w-1 rounded-full bg-accent" />
                    Suivi du ticket en temps réel
                  </li>
                </ul>
                {!alertsEnabled && (
                  <button
                    onClick={() => void handleEnableAlerts()}
                    className="mt-4 min-h-11 w-full rounded-xl bg-accent px-4 py-3 font-semibold text-accent-foreground"
                  >
                    Activer les alertes sur ce téléphone
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Info Box */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.7 }}
          className="rounded-2xl border border-accent/20 bg-gradient-to-br from-accent/10 to-accent/5 p-4 text-center"
        >
          <p className="text-sm text-muted-foreground">
            Vous pouvez partir et revenir. Cette page se met à jour automatiquement.
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
