import { motion } from "motion/react";
import { ArrowLeft, Bell, Coffee, Phone, UserCheck, UserX, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/barbershop/api-client";
import {
  requestNotificationPermission,
  triggerLocalAlert,
} from "@/lib/barbershop/notifications";
import type { Barber, QueueTicket } from "@/lib/barbershop/types";

interface BarberDashboardProps {
  onBack: () => void;
}

export function BarberDashboard({ onBack }: BarberDashboardProps) {
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [selectedBarberId, setSelectedBarberId] = useState("");
  const [barber, setBarber] = useState<Barber | null>(null);
  const [queue, setQueue] = useState<QueueTicket[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [queueNotice, setQueueNotice] = useState("");
  const knownQueueIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedQueueRef = useRef(false);

  async function loadBarbers() {
    const data = await apiRequest<{ barbers: Barber[] }>("/api/barbers");
    setBarbers(data.barbers);
    setSelectedBarberId((current) => current || data.barbers[0]?.id || "");
  }

  async function loadQueue(barberId: string) {
    if (!barberId) return;
    const data = await apiRequest<{ barber: Barber; queue: QueueTicket[] }>(
      `/api/barbers/${barberId}/queue`,
    );
    setBarber(data.barber);
    setQueue(data.queue);
  }

  useEffect(() => {
    let cancelled = false;
    setAlertsEnabled(localStorage.getItem("doigtdor-barber-alerts") === "enabled");

    async function load() {
      try {
        await loadBarbers();
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Impossible de charger les coiffeurs.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    knownQueueIdsRef.current = new Set();
    hasLoadedQueueRef.current = false;
  }, [selectedBarberId]);

  useEffect(() => {
    if (!selectedBarberId) return;
    let cancelled = false;

    async function load() {
      try {
        await loadQueue(selectedBarberId);
        if (!cancelled) setError("");
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Impossible de charger la file.");
      }
    }

    void load();
    const interval = window.setInterval(load, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [selectedBarberId]);

  useEffect(() => {
    const currentIds = new Set(queue.map((ticket) => ticket.id));

    if (!hasLoadedQueueRef.current) {
      knownQueueIdsRef.current = currentIds;
      hasLoadedQueueRef.current = true;
      return;
    }

    const newTickets = queue.filter((ticket) => !knownQueueIdsRef.current.has(ticket.id));
    knownQueueIdsRef.current = currentIds;
    if (newTickets.length === 0) return;

    const latest = newTickets[newTickets.length - 1];
    setQueueNotice(`${latest.ticketNumber} vient d'entrer dans votre file.`);

    if (alertsEnabled) {
      triggerLocalAlert({
        title: "Doigt d'Or - nouveau client",
        body: `${latest.ticketNumber} est dans votre file.`,
        tag: `barber-${latest.id}`,
      });
    }

    const timeout = window.setTimeout(() => setQueueNotice(""), 6000);
    return () => window.clearTimeout(timeout);
  }, [alertsEnabled, queue]);

  const handleEnableAlerts = async () => {
    await requestNotificationPermission();
    localStorage.setItem("doigtdor-barber-alerts", "enabled");
    setAlertsEnabled(true);
    triggerLocalAlert({
      title: "Doigt d'Or - alertes activées",
      body: "Les nouveaux clients feront sonner ce téléphone.",
      tag: "barber-alerts-enabled",
    });
  };

  const handleStatusChange = async (status: "available" | "break") => {
    if (!selectedBarberId) return;
    try {
      const data = await apiRequest<{ barber: Barber }>(`/api/barbers/${selectedBarberId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setBarber(data.barber);
      await loadQueue(selectedBarberId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de mettre à jour le statut.");
    }
  };

  const handleNextClient = async () => {
    if (!selectedBarberId) return;
    try {
      const data = await apiRequest<{ barber: Barber; queue: QueueTicket[] }>(
        `/api/barbers/${selectedBarberId}/next`,
        { method: "POST" },
      );
      setBarber(data.barber);
      setQueue(data.queue);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'appeler le client suivant.");
    }
  };

  const handleNoShow = async (ticketId: string) => {
    try {
      const data = await apiRequest<{ barber: Barber; queue: QueueTicket[] }>("/api/tickets/no-show", {
        method: "POST",
        body: JSON.stringify({ ticketId }),
      });
      setBarber(data.barber);
      setQueue(data.queue);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de marquer le client absent.");
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-5">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mx-auto max-w-md"
      >
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={onBack}
            className="mb-4 flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Retour</span>
          </button>

          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold leading-tight">
              Tableau de bord de {barber?.name || "coiffeur"}
            </h1>
          </div>
        </div>

        <div className="mb-4">
          <select
            value={selectedBarberId}
            onChange={(event) => setSelectedBarberId(event.target.value)}
            className="min-h-12 w-full rounded-xl border border-border bg-card px-4 py-3"
          >
            {barbers.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="mb-4 rounded-2xl border border-border bg-card px-4 py-3">
          <div className="flex items-start gap-3">
            <Bell className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                Alertes file {alertsEnabled ? "activées" : "désactivées"}
              </p>
              {queueNotice ? (
                <p className="mt-1 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-semibold text-accent">
                  {queueNotice}
                </p>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">
                  Son et vibration quand un nouveau client arrive.
                </p>
              )}
            </div>
          </div>
          {!alertsEnabled && (
            <button
              onClick={() => void handleEnableAlerts()}
              className="mt-3 min-h-11 w-full rounded-xl bg-accent px-4 py-3 font-semibold text-accent-foreground"
            >
              Activer les alertes
            </button>
          )}
        </div>

        {isLoading && (
          <div className="mb-4 rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            Chargement de la file...
          </div>
        )}

        {/* Status Toggle */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="mb-5 grid grid-cols-2 gap-3"
        >
          <button
            onClick={() => void handleStatusChange("available")}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold transition-all duration-200 ${
              barber?.status !== "break"
                ? "border-2 border-accent bg-accent text-accent-foreground shadow-lg shadow-accent/20"
                : "border border-border bg-card text-muted-foreground hover:border-accent/50"
            }`}
          >
            <UserCheck className="h-4 w-4" />
            Disponible
          </button>
          <button
            onClick={() => void handleStatusChange("break")}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold transition-all duration-200 ${
              barber?.status === "break"
                ? "border-2 border-accent bg-accent text-accent-foreground shadow-lg shadow-accent/20"
                : "border border-border bg-card text-muted-foreground hover:border-accent/50"
            }`}
          >
            <Coffee className="h-4 w-4" />
            En pause
          </button>
        </motion.div>

        {/* Current Ticket Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="relative mb-5 overflow-hidden rounded-3xl border-2 border-accent/30 bg-gradient-to-br from-card via-card/80 to-muted/50 p-6 shadow-2xl"
        >
          <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-accent/10 blur-3xl" />
          <div className="absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-accent/5 blur-3xl" />

          <div className="relative text-center">
            <p className="mb-2 text-sm uppercase tracking-wider text-muted-foreground">
              En cours
            </p>
            <h2 className="mb-6 bg-gradient-to-r from-accent via-white to-accent bg-clip-text text-6xl font-bold tracking-tight text-transparent">
              {barber?.currentTicket || "-"}
            </h2>

            <button
              onClick={handleNextClient}
              disabled={barber?.status === "break"}
              className="min-h-14 w-full rounded-xl bg-primary px-8 py-4 text-lg font-bold text-primary-foreground transition-all duration-200 hover:bg-accent hover:text-accent-foreground hover:shadow-lg hover:shadow-accent/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-primary"
            >
              Client suivant
            </button>
          </div>
        </motion.div>

        {/* Queue List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg backdrop-blur-sm"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-lg font-bold">
              <Users className="h-5 w-5 text-accent" />
              File d'attente
            </h3>
            <span className="rounded-full bg-accent/20 px-3 py-1 text-sm font-semibold text-accent">
              {queue.length} en attente
            </span>
          </div>

          {queue.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              Aucun client en attente
            </div>
          ) : (
            <div className="space-y-3">
              {queue.map((ticket, index) => (
                <motion.div
                  key={ticket.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="rounded-xl border border-border bg-muted/30 p-4 transition-all duration-200 hover:border-accent/50"
                >
                  <div className="mb-3 flex items-center gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/20 text-sm font-bold text-accent">
                      {index + 1}
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono text-lg font-bold">{ticket.ticketNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        Arrivé à {ticket.timeJoined}
                        {ticket.isVip ? " • VIP" : ""}
                      </p>
                      <a
                        href={`tel:${ticket.phoneNumber.replace(/\s/g, "")}`}
                        className="mt-1 flex items-center gap-1 text-sm font-medium text-accent"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        {ticket.phoneNumber}
                      </a>
                    </div>
                  </div>

                  <button
                    onClick={() => handleNoShow(ticket.id)}
                    className="min-h-11 w-full rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive transition-all duration-200 hover:border-destructive hover:bg-destructive/20"
                  >
                    <span className="flex items-center justify-center gap-2">
                      <UserX className="h-3.5 w-3.5" />
                      Absent
                    </span>
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}
