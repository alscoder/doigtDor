import { motion } from "motion/react";
import {
  Users,
  Clock,
  UserCheck,
  TrendingUp,
  Edit,
  Plus,
  LayoutDashboard,
  Settings,
  Scissors,
  ListOrdered,
  ArrowLeft,
  Bell,
  Globe,
  Store,
  Save,
  AlertCircle,
  Trash2,
  X,
  Crown,
  CheckCircle,
  QrCode,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/barbershop/api-client";
import {
  requestNotificationPermission,
  triggerLocalAlert,
} from "@/lib/barbershop/notifications";
import type { AdminOverview, Barber, ShopSettings } from "@/lib/barbershop/types";

interface AdminDashboardProps {
  onBack: () => void;
}

interface BarberFormState {
  name: string;
  specialty: string;
  image: string;
  rating: number;
}

const emptyBarberForm: BarberFormState = {
  name: "",
  specialty: "",
  image: "",
  rating: 4.8,
};

export function AdminDashboard({ onBack }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "barbers" | "queue" | "settings"
  >("dashboard");

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState("");
  const [editingBarberId, setEditingBarberId] = useState<string | null>(null);
  const [barberForm, setBarberForm] = useState<BarberFormState>(emptyBarberForm);
  const [isSaving, setIsSaving] = useState(false);
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [vipNotice, setVipNotice] = useState("");
  const [siteUrl, setSiteUrl] = useState("");
  const knownVipIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedVipRef = useRef(false);
  const [settings, setSettings] = useState<ShopSettings>({
    shopName: "Doigt d'Or",
    address: "Quartier Hippodrome, Bamako, Mali",
    openingTime: "09:00",
    closingTime: "20:00",
    averageServiceMinutes: 7,
    maxClientsPerBarber: 10,
    automaticQueue: true,
    smsNotifications: false,
    emailNotifications: true,
    soundAlerts: true,
    language: "fr",
    timezone: "africa/bamako",
  });

  const barbers = overview?.barbers ?? [];
  const pendingVipTickets = overview?.pendingVipTickets ?? [];
  const stats =
    overview?.stats ?? {
      totalClients: 0,
      avgWaitTime: "0 min",
      activeBarbers: 0,
      peopleWaiting: 0,
    };

  async function loadOverview() {
    const data = await apiRequest<AdminOverview>("/api/admin/overview");
    setOverview(data);
    setSettings(data.settings);
  }

  useEffect(() => {
    setSiteUrl(window.location.origin);
    setAlertsEnabled(localStorage.getItem("doigtdor-admin-alerts") === "enabled");
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timeoutId: number | undefined;

    async function load() {
      try {
        await loadOverview();
        if (!cancelled) setError("");
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Impossible de charger l'administration.");
      } finally {
        if (!cancelled) {
          timeoutId = window.setTimeout(load, error ? 15000 : 5000);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [error]);

  useEffect(() => {
    const currentIds = new Set(pendingVipTickets.map((ticket) => ticket.id));

    if (!hasLoadedVipRef.current) {
      knownVipIdsRef.current = currentIds;
      hasLoadedVipRef.current = true;
      return;
    }

    const newTickets = pendingVipTickets.filter((ticket) => !knownVipIdsRef.current.has(ticket.id));
    knownVipIdsRef.current = currentIds;
    if (newTickets.length === 0) return;

    const latest = newTickets[newTickets.length - 1];
    setVipNotice(`${latest.ticketNumber} attend validation VIP.`);

    if (alertsEnabled) {
      triggerLocalAlert({
        title: "Doigt d'Or - VIP à valider",
        body: `${latest.ticketNumber} attend validation au comptoir.`,
        tag: `vip-${latest.id}`,
        tone: "urgent",
      });
    }

    const timeout = window.setTimeout(() => setVipNotice(""), 6000);
    return () => window.clearTimeout(timeout);
  }, [alertsEnabled, pendingVipTickets]);

  const handleEnableAlerts = async () => {
    await requestNotificationPermission();
    localStorage.setItem("doigtdor-admin-alerts", "enabled");
    setAlertsEnabled(true);
    triggerLocalAlert({
      title: "Doigt d'Or - alertes activées",
      body: "Les demandes VIP feront sonner ce téléphone.",
      tag: "admin-alerts-enabled",
    });
  };

  const resetBarberForm = () => {
    setEditingBarberId(null);
    setBarberForm(emptyBarberForm);
  };

  const handleEditBarber = (barber: Barber) => {
    setEditingBarberId(barber.id);
    setBarberForm({
      name: barber.name,
      specialty: barber.specialty,
      image: barber.image,
      rating: barber.rating,
    });
  };

  const handleSaveBarber = async () => {
    if (!barberForm.name.trim() || !barberForm.specialty.trim()) return;
    setIsSaving(true);
    try {
      if (editingBarberId) {
        await apiRequest(`/api/barbers/${editingBarberId}`, {
          method: "PATCH",
          body: JSON.stringify(barberForm),
        });
      } else {
        await apiRequest("/api/barbers", {
          method: "POST",
          body: JSON.stringify(barberForm),
        });
      }
      resetBarberForm();
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'enregistrer le coiffeur.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteBarber = async (barberId: string) => {
    setIsSaving(true);
    try {
      await apiRequest(`/api/barbers/${barberId}`, { method: "DELETE" });
      if (editingBarberId === barberId) resetBarberForm();
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de supprimer le coiffeur.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (barberId: string, status: "available" | "break") => {
    try {
      await apiRequest(`/api/barbers/${barberId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de modifier le statut.");
    }
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      const data = await apiRequest<{ settings: ShopSettings }>("/api/admin/settings", {
        method: "PATCH",
        body: JSON.stringify(settings),
      });
      setSettings(data.settings);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'enregistrer les paramètres.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleVipDecision = async (ticketId: string, decision: "approve" | "reject") => {
    setIsSaving(true);
    try {
      await apiRequest(
        `/api/tickets/${ticketId}/${decision === "approve" ? "approve-vip" : "reject-vip"}`,
        { method: "POST" },
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de traiter la demande VIP.");
    } finally {
      setIsSaving(false);
    }
  };

  const statusLabel = (status: Barber["status"]) =>
    status === "available" ? "Disponible" : status === "busy" ? "Occupé" : "Pause";

  return (
    <div className="min-h-screen bg-background">
      <div className="flex flex-col">
        <motion.aside
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="sticky top-0 z-40 border-b border-sidebar-border bg-sidebar/95 p-4 backdrop-blur"
        >
          <div className="mb-4">
            <button
              onClick={onBack}
              className="mb-4 flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Retour</span>
            </button>
            <div className="flex items-center gap-2">
              <Scissors className="h-7 w-7 text-accent" />
              <h1 className="bg-gradient-to-r from-accent via-accent to-white bg-clip-text text-2xl font-bold leading-tight text-transparent">
                Doigt d'Or
              </h1>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Panneau d'administration</p>
          </div>

          <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`relative flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                activeTab === "dashboard"
                  ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-lg"
                  : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground"
              }`}
            >
              <LayoutDashboard className="h-5 w-5" />
              Tableau de bord
              {pendingVipTickets.length > 0 && (
                <span className="ml-1 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
                  {pendingVipTickets.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("barbers")}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                activeTab === "barbers"
                  ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-lg"
                  : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground"
              }`}
            >
              <Scissors className="h-5 w-5" />
              Coiffeurs
            </button>
            <button
              onClick={() => setActiveTab("queue")}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                activeTab === "queue"
                  ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-lg"
                  : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground"
              }`}
            >
              <ListOrdered className="h-5 w-5" />
              Vue d'ensemble
            </button>
            <button
              onClick={() => setActiveTab("settings")}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                activeTab === "settings"
                  ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-lg"
                  : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground"
              }`}
            >
              <Settings className="h-5 w-5" />
              Paramètres
            </button>
          </nav>
        </motion.aside>

        <main className="flex-1 p-4 pb-8">
          {error && (
            <div className="mb-6 flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}

          {activeTab === "dashboard" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="mb-5 text-3xl font-bold">Tableau de bord</h2>

              <div className="mb-4 rounded-2xl border border-border bg-card/70 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/20 text-accent">
                    <Bell className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      Alertes admin {alertsEnabled ? "activées" : "désactivées"}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Son, vibration et notification quand un client demande le VIP.
                    </p>
                    {vipNotice && (
                      <p className="mt-2 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-semibold text-accent">
                        {vipNotice}
                      </p>
                    )}
                  </div>
                </div>
                {!alertsEnabled && (
                  <button
                    onClick={() => void handleEnableAlerts()}
                    className="mt-3 min-h-11 w-full rounded-xl bg-accent px-4 py-3 font-semibold text-accent-foreground"
                  >
                    Activer les alertes sur ce téléphone
                  </button>
                )}
              </div>

              <div className="mb-6 grid grid-cols-2 gap-3">
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                  className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg backdrop-blur-sm"
                >
                  <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-accent/5 blur-2xl" />
                  <div className="relative">
                    <div className="mb-4 flex items-center justify-between">
                      <TrendingUp className="h-7 w-7 text-accent" />
                      <span className="rounded-full bg-accent/20 px-2 py-1 text-[10px] font-semibold text-accent">
                        Aujourd'hui
                      </span>
                    </div>
                    <p className="mb-1 text-sm text-muted-foreground">
                      Clients totaux
                    </p>
                    <p className="text-3xl font-bold">{stats.totalClients}</p>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, delay: 0.2 }}
                  className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg backdrop-blur-sm"
                >
                  <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-accent/5 blur-2xl" />
                  <div className="relative">
                    <div className="mb-4">
                      <Clock className="h-7 w-7 text-accent" />
                    </div>
                    <p className="mb-1 text-sm text-muted-foreground">
                      Temps d'attente moyen
                    </p>
                    <p className="text-3xl font-bold">{stats.avgWaitTime}</p>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, delay: 0.3 }}
                  className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg backdrop-blur-sm"
                >
                  <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-accent/5 blur-2xl" />
                  <div className="relative">
                    <div className="mb-4">
                      <UserCheck className="h-7 w-7 text-accent" />
                    </div>
                    <p className="mb-1 text-sm text-muted-foreground">
                      Coiffeurs actifs
                    </p>
                    <p className="text-3xl font-bold">{stats.activeBarbers}</p>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, delay: 0.4 }}
                  className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg backdrop-blur-sm"
                >
                  <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-accent/5 blur-2xl" />
                  <div className="relative">
                    <div className="mb-4">
                      <Users className="h-7 w-7 text-accent" />
                    </div>
                    <p className="mb-1 text-sm text-muted-foreground">
                      Personnes en attente
                    </p>
                    <p className="text-3xl font-bold">{stats.peopleWaiting}</p>
                  </div>
                </motion.div>
              </div>

              <div className="mb-6 rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/10 to-card/50 p-4 shadow-lg">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
                      <Crown className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold">Demandes VIP à valider</h3>
                      <p className="text-sm text-muted-foreground">
                        Le paiement se fait au comptoir avant approbation.
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">
                    {pendingVipTickets.length}
                  </span>
                </div>

                {pendingVipTickets.length === 0 ? (
                  <div className="rounded-xl border border-border bg-background/40 p-4 text-sm text-muted-foreground">
                    Aucune demande VIP en attente.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingVipTickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="rounded-xl border border-border bg-background/40 p-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-lg font-bold text-accent">
                              {ticket.ticketNumber}
                            </span>
                            <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-semibold text-accent">
                              VIP
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {ticket.phoneNumber} • Coiffeur demandé : {ticket.barberName}
                          </p>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <button
                            onClick={() => void handleVipDecision(ticket.id, "approve")}
                            disabled={isSaving}
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
                          >
                            <CheckCircle className="h-4 w-4" />
                            Valider
                          </button>
                          <button
                            onClick={() => void handleVipDecision(ticket.id, "reject")}
                            disabled={isSaving}
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/20 disabled:opacity-50"
                          >
                            <X className="h-4 w-4" />
                            Refuser
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === "barbers" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-3xl font-bold">Gestion des coiffeurs</h2>
              </div>

              <div className="mb-6 rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <h3 className="text-xl font-bold">
                    {editingBarberId ? "Modifier le coiffeur" : "Ajouter un coiffeur"}
                  </h3>
                  {editingBarberId && (
                    <button
                      onClick={resetBarberForm}
                      className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm hover:border-accent hover:bg-accent/10"
                    >
                      <X className="h-4 w-4" />
                      Annuler
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <input
                    value={barberForm.name}
                    onChange={(event) =>
                      setBarberForm((current) => ({ ...current, name: event.target.value }))
                    }
                    placeholder="Nom"
                    className="rounded-xl border border-border bg-muted/30 px-4 py-3"
                  />
                  <input
                    value={barberForm.specialty}
                    onChange={(event) =>
                      setBarberForm((current) => ({ ...current, specialty: event.target.value }))
                    }
                    placeholder="Spécialité"
                    className="rounded-xl border border-border bg-muted/30 px-4 py-3"
                  />
                  <input
                    value={barberForm.image}
                    onChange={(event) =>
                      setBarberForm((current) => ({ ...current, image: event.target.value }))
                    }
                    placeholder="URL image"
                    className="rounded-xl border border-border bg-muted/30 px-4 py-3"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={barberForm.rating}
                      min="0"
                      max="5"
                      step="0.1"
                      onChange={(event) =>
                        setBarberForm((current) => ({
                          ...current,
                          rating: Number(event.target.value),
                        }))
                      }
                      className="min-w-0 flex-1 rounded-xl border border-border bg-muted/30 px-4 py-3"
                    />
                    <button
                      onClick={handleSaveBarber}
                      disabled={isSaving || !barberForm.name.trim() || !barberForm.specialty.trim()}
                      className="flex min-h-12 items-center gap-2 rounded-xl bg-accent px-5 py-3 font-semibold text-accent-foreground transition-all duration-200 hover:bg-accent/90 disabled:opacity-50"
                    >
                      <Plus className="h-5 w-5" />
                      {editingBarberId ? "Modifier" : "Créer"}
                    </button>
                  </div>
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="hidden overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 shadow-lg backdrop-blur-sm"
              >
                <table className="w-full">
                  <thead className="border-b border-border bg-muted/30">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-muted-foreground">
                        Nom
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-muted-foreground">
                        Spécialité
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-muted-foreground">
                        Note
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-muted-foreground">
                        Statut
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-muted-foreground">
                        Ticket actuel
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-muted-foreground">
                        Longueur de la file
                      </th>
                      <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {barbers.map((barber, index) => (
                      <motion.tr
                        key={barber.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="border-b border-border transition-colors hover:bg-muted/20"
                      >
                        <td className="px-6 py-4 font-medium">{barber.name}</td>
                        <td className="px-6 py-4 text-sm text-muted-foreground">
                          {barber.specialty}
                        </td>
                        <td className="px-6 py-4 font-mono text-sm">
                          {barber.rating.toFixed(1)}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                              barber.status === "available"
                                ? "bg-green-500/20 text-green-400"
                                : barber.status === "busy"
                                  ? "bg-accent/20 text-accent"
                                  : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {statusLabel(barber.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-sm">
                          {barber.currentTicket}
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-semibold">
                            {barber.queueLength}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleEditBarber(barber)}
                            className="mr-2 inline-flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-1.5 text-sm font-medium transition-all duration-200 hover:border-accent hover:bg-accent/10 hover:text-accent"
                          >
                            <Edit className="h-3.5 w-3.5" />
                            Modifier
                          </button>
                          <button
                            onClick={() =>
                              void handleStatusChange(
                                barber.id,
                                barber.status === "break" ? "available" : "break",
                              )
                            }
                            className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-1.5 text-sm font-medium transition-all duration-200 hover:border-accent hover:bg-accent/10 hover:text-accent"
                          >
                            {barber.status === "break" ? "Activer" : "Pause"}
                          </button>
                          <button
                            onClick={() => void handleDeleteBarber(barber.id)}
                            disabled={isSaving || barber.queueLength > 0 || barber.currentTicket !== "-"}
                            className="ml-2 inline-flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-sm font-medium text-destructive transition-all duration-200 hover:border-destructive hover:bg-destructive/20 disabled:cursor-not-allowed disabled:opacity-40"
                            title={
                              barber.queueLength > 0 || barber.currentTicket !== "-"
                                ? "Impossible de supprimer un coiffeur avec des tickets actifs"
                                : "Supprimer le coiffeur"
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Supprimer
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </motion.div>

              <div className="space-y-3">
                {barbers.map((barber) => (
                  <motion.div
                    key={barber.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg"
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-xl font-bold">{barber.name}</h3>
                        <p className="text-sm text-muted-foreground">{barber.specialty}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                          barber.status === "available"
                            ? "bg-green-500/20 text-green-400"
                            : barber.status === "busy"
                              ? "bg-accent/20 text-accent"
                              : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {statusLabel(barber.status)}
                      </span>
                    </div>

                    <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl border border-border bg-muted/20 p-3 text-center">
                      <div>
                        <p className="text-xs text-muted-foreground">Note</p>
                        <p className="font-bold">{barber.rating.toFixed(1)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">En cours</p>
                        <p className="font-mono font-bold text-accent">{barber.currentTicket}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">File</p>
                        <p className="font-bold">{barber.queueLength}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleEditBarber(barber)}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2 text-sm font-medium hover:border-accent hover:bg-accent/10 hover:text-accent"
                      >
                        <Edit className="h-4 w-4" />
                        Modifier
                      </button>
                      <button
                        onClick={() =>
                          void handleStatusChange(
                            barber.id,
                            barber.status === "break" ? "available" : "break",
                          )
                        }
                        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-muted/30 px-3 py-2 text-sm font-medium hover:border-accent hover:bg-accent/10"
                      >
                        {barber.status === "break" ? "Activer" : "Pause"}
                      </button>
                      <button
                        onClick={() => void handleDeleteBarber(barber.id)}
                        disabled={isSaving || barber.queueLength > 0 || barber.currentTicket !== "-"}
                        className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive hover:border-destructive hover:bg-destructive/20 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                        Supprimer
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === "queue" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="mb-6 text-3xl font-bold">Vue d'ensemble de la file</h2>

              {/* Queue Overview Cards */}
              <div className="space-y-6">
                {barbers.map((barber, index) => (
                  <motion.div
                    key={barber.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                    className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg backdrop-blur-sm"
                  >
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/20">
                          <Scissors className="h-6 w-6 text-accent" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-xl font-bold">{barber.name}</h3>
                          <span
                            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                              barber.status === "available"
                                ? "bg-green-500/20 text-green-400"
                                : barber.status === "busy"
                                  ? "bg-accent/20 text-accent"
                                  : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {statusLabel(barber.status)}
                          </span>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm text-muted-foreground">
                          Ticket actuel
                        </p>
                        <p className="font-mono text-2xl font-bold text-accent">
                          {barber.currentTicket}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-muted/20 p-3">
                      <div>
                        <p className="mb-1 text-sm text-muted-foreground">
                          En attente
                        </p>
                        <p className="text-xl font-bold">
                          {barber.queueLength}
                        </p>
                      </div>
                      <div>
                        <p className="mb-1 text-sm text-muted-foreground">
                          Temps estimé
                        </p>
                        <p className="text-xl font-bold">
                          {barber.queueLength * settings.averageServiceMinutes} min
                        </p>
                      </div>
                      <div>
                        <p className="mb-1 text-sm text-muted-foreground">
                          Clients aujourd'hui
                        </p>
                        <p className="text-xl font-bold">
                          {barber.todayClients}
                        </p>
                      </div>
                    </div>

                    {barber.queuePreview.length > 0 && (
                      <div className="mt-4">
                        <p className="mb-2 text-sm font-semibold text-muted-foreground">
                          Tickets en attente :
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {barber.queuePreview.map((ticket) => (
                              <div
                                key={ticket.id}
                                className="rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-mono font-semibold text-accent"
                              >
                                {ticket.ticketNumber}
                                {ticket.isVip ? " VIP" : ""}
                              </div>
                            ))}
                          {barber.queueLength > 5 && (
                            <div className="flex items-center px-2 text-sm text-muted-foreground">
                              +{barber.queueLength - 5}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === "settings" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="mb-6 text-3xl font-bold">Paramètres</h2>

              <div className="space-y-5">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/10 to-card/50 p-4 shadow-lg"
                >
                  <div className="mb-4 flex items-center gap-3">
                    <QrCode className="h-6 w-6 text-accent" />
                    <h3 className="text-xl font-bold">QR code client</h3>
                  </div>
                  <div className="grid gap-4">
                    <div className="w-fit rounded-xl bg-white p-3">
                      {siteUrl ? (
                        <img
                          src={`/api/qr?url=${encodeURIComponent(siteUrl)}`}
                          alt={`QR code vers ${siteUrl}`}
                          className="h-40 w-40"
                        />
                      ) : (
                        <div className="h-40 w-40 bg-muted" />
                      )}
                    </div>
                    <div className="flex flex-col justify-center">
                      <p className="mb-2 text-sm text-muted-foreground">
                        Affichez ce QR code au comptoir ou à l'entrée. Le client scanne,
                        arrive sur le site, entre son numéro et choisit File normale ou VIP.
                      </p>
                      <div className="overflow-hidden rounded-xl border border-border bg-muted/20 px-4 py-3 font-mono text-xs text-accent">
                        {siteUrl || "URL du site"}
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Shop Information */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                  className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg backdrop-blur-sm"
                >
                  <div className="mb-4 flex items-center gap-3">
                    <Store className="h-6 w-6 text-accent" />
                    <h3 className="text-xl font-bold">Informations du salon</h3>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm text-muted-foreground">
                        Nom du salon
                      </label>
                      <input
                        type="text"
                        value={settings.shopName}
                        onChange={(event) =>
                          setSettings((current) => ({ ...current, shopName: event.target.value }))
                        }
                        className="w-full rounded-xl border border-border bg-muted/30 px-4 py-3 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm text-muted-foreground">
                        Adresse
                      </label>
                      <input
                        type="text"
                        value={settings.address}
                        onChange={(event) =>
                          setSettings((current) => ({ ...current, address: event.target.value }))
                        }
                        className="w-full rounded-xl border border-border bg-muted/30 px-4 py-3 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="mb-2 block text-sm text-muted-foreground">
                          Heure d'ouverture
                        </label>
                        <input
                          type="time"
                          value={settings.openingTime}
                          onChange={(event) =>
                            setSettings((current) => ({ ...current, openingTime: event.target.value }))
                          }
                          className="w-full rounded-xl border border-border bg-muted/30 px-4 py-3 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                        />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm text-muted-foreground">
                          Heure de fermeture
                        </label>
                        <input
                          type="time"
                          value={settings.closingTime}
                          onChange={(event) =>
                            setSettings((current) => ({ ...current, closingTime: event.target.value }))
                          }
                          className="w-full rounded-xl border border-border bg-muted/30 px-4 py-3 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Queue Settings */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.2 }}
                  className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg backdrop-blur-sm"
                >
                  <div className="mb-4 flex items-center gap-3">
                    <ListOrdered className="h-6 w-6 text-accent" />
                    <h3 className="text-xl font-bold">Configuration de la file</h3>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm text-muted-foreground">
                        Temps moyen par client (minutes)
                      </label>
                      <input
                        type="number"
                        value={settings.averageServiceMinutes}
                        onChange={(event) =>
                          setSettings((current) => ({
                            ...current,
                            averageServiceMinutes: Number(event.target.value),
                          }))
                        }
                        min="1"
                        max="60"
                        className="w-full rounded-xl border border-border bg-muted/30 px-4 py-3 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm text-muted-foreground">
                        Nombre maximum de clients par coiffeur
                      </label>
                      <input
                        type="number"
                        value={settings.maxClientsPerBarber}
                        onChange={(event) =>
                          setSettings((current) => ({
                            ...current,
                            maxClientsPerBarber: Number(event.target.value),
                          }))
                        }
                        min="1"
                        max="50"
                        className="w-full rounded-xl border border-border bg-muted/30 px-4 py-3 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-border bg-muted/20 p-4">
                      <div>
                        <p className="font-semibold">File d'attente automatique</p>
                        <p className="text-sm text-muted-foreground">
                          Distribue automatiquement les clients
                        </p>
                      </div>
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={settings.automaticQueue}
                          onChange={(event) =>
                            setSettings((current) => ({
                              ...current,
                              automaticQueue: event.target.checked,
                            }))
                          }
                        />
                        <div className="peer h-6 w-11 rounded-full bg-muted after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-muted after:bg-background after:transition-all after:content-[''] peer-checked:bg-accent peer-checked:after:translate-x-full peer-checked:after:border-accent peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-accent/20"></div>
                      </label>
                    </div>
                  </div>
                </motion.div>

                {/* Notifications */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.3 }}
                  className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg backdrop-blur-sm"
                >
                  <div className="mb-4 flex items-center gap-3">
                    <Bell className="h-6 w-6 text-accent" />
                    <h3 className="text-xl font-bold">Notifications</h3>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between rounded-xl border border-border bg-muted/20 p-4">
                      <div>
                        <p className="font-semibold">Notifications SMS</p>
                        <p className="text-sm text-muted-foreground">
                          Envoyer des SMS aux clients
                        </p>
                      </div>
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={settings.smsNotifications}
                          onChange={(event) =>
                            setSettings((current) => ({
                              ...current,
                              smsNotifications: event.target.checked,
                            }))
                          }
                        />
                        <div className="peer h-6 w-11 rounded-full bg-muted after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-muted after:bg-background after:transition-all after:content-[''] peer-checked:bg-accent peer-checked:after:translate-x-full peer-checked:after:border-accent peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-accent/20"></div>
                      </label>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-border bg-muted/20 p-4">
                      <div>
                        <p className="font-semibold">Notifications Email</p>
                        <p className="text-sm text-muted-foreground">
                          Envoyer des emails de confirmation
                        </p>
                      </div>
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={settings.emailNotifications}
                          onChange={(event) =>
                            setSettings((current) => ({
                              ...current,
                              emailNotifications: event.target.checked,
                            }))
                          }
                        />
                        <div className="peer h-6 w-11 rounded-full bg-muted after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-muted after:bg-background after:transition-all after:content-[''] peer-checked:bg-accent peer-checked:after:translate-x-full peer-checked:after:border-accent peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-accent/20"></div>
                      </label>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-border bg-muted/20 p-4">
                      <div>
                        <p className="font-semibold">Alertes sonores</p>
                        <p className="text-sm text-muted-foreground">
                          Son lors d'un nouveau client
                        </p>
                      </div>
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={settings.soundAlerts}
                          onChange={(event) =>
                            setSettings((current) => ({
                              ...current,
                              soundAlerts: event.target.checked,
                            }))
                          }
                        />
                        <div className="peer h-6 w-11 rounded-full bg-muted after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-muted after:bg-background after:transition-all after:content-[''] peer-checked:bg-accent peer-checked:after:translate-x-full peer-checked:after:border-accent peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-accent/20"></div>
                      </label>
                    </div>
                  </div>
                </motion.div>

                {/* Language Settings */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.4 }}
                  className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-4 shadow-lg backdrop-blur-sm"
                >
                  <div className="mb-4 flex items-center gap-3">
                    <Globe className="h-6 w-6 text-accent" />
                    <h3 className="text-xl font-bold">Langue et région</h3>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm text-muted-foreground">
                        Langue
                      </label>
                      <select
                        value={settings.language}
                        onChange={(event) =>
                          setSettings((current) => ({ ...current, language: event.target.value }))
                        }
                        className="w-full rounded-xl border border-border bg-muted/30 px-4 py-3 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      >
                        <option value="fr">Français</option>
                        <option value="en">English</option>
                        <option value="es">Español</option>
                        <option value="de">Deutsch</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm text-muted-foreground">
                        Fuseau horaire
                      </label>
                      <select
                        value={settings.timezone}
                        onChange={(event) =>
                          setSettings((current) => ({ ...current, timezone: event.target.value }))
                        }
                        className="w-full rounded-xl border border-border bg-muted/30 px-4 py-3 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      >
                        <option value="africa/bamako">Afrique/Bamako (GMT+0)</option>
                        <option value="africa/abidjan">Afrique/Abidjan (GMT+0)</option>
                        <option value="africa/dakar">Afrique/Dakar (GMT+0)</option>
                      </select>
                    </div>
                  </div>
                </motion.div>

                {/* Save Button */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.5 }}
                  className="grid grid-cols-1 gap-3"
                >
                  <button
                    onClick={handleSaveSettings}
                    disabled={isSaving}
                    className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-4 font-semibold text-accent-foreground transition-all duration-200 hover:bg-accent/90 hover:shadow-lg hover:shadow-accent/30 disabled:opacity-50"
                  >
                    <Save className="h-5 w-5" />
                    Enregistrer les modifications
                  </button>
                  <button className="min-h-12 rounded-xl border border-border bg-transparent px-6 py-4 font-semibold transition-all duration-200 hover:border-accent hover:bg-accent/10">
                    Annuler
                  </button>
                </motion.div>

                {/* Info Alert */}
                <div className="flex items-start gap-3 rounded-xl border border-accent/30 bg-accent/10 p-4">
                  <AlertCircle className="h-5 w-5 flex-shrink-0 text-accent" />
                  <p className="text-sm text-muted-foreground">
                    Les modifications seront appliquées immédiatement à tous les
                    utilisateurs connectés.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </main>
      </div>
    </div>
  );
}
