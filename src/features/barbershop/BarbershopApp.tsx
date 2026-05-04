"use client";

import { useState } from "react";
import { LandingPage } from "@/components/barbershop/LandingPage";
import { TicketScreen } from "@/components/barbershop/TicketScreen";
import { BarberDashboard } from "@/components/barbershop/BarberDashboard";
import { AdminDashboard } from "@/components/barbershop/AdminDashboard";
import { QRScanPage } from "@/components/barbershop/QRScanPage";
import { VIPSelection } from "@/components/barbershop/VIPSelection";
import { apiRequest } from "@/lib/barbershop/api-client";
import type { TicketDetails } from "@/lib/barbershop/types";

type Screen = "landing" | "qrscan" | "vip" | "ticket" | "barber" | "admin";

export function BarbershopApp() {
  const [currentScreen, setCurrentScreen] = useState<Screen>("landing");
  const [activeTicket, setActiveTicket] = useState<TicketDetails | null>(null);
  const [isVIP, setIsVIP] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [error, setError] = useState("");
  const [isCreatingTicket, setIsCreatingTicket] = useState(false);

  const handleScanQR = () => {
    setCurrentScreen("qrscan");
  };

  const handleQRScanned = (phone: string) => {
    setPhoneNumber(phone);
  };

  const createTicket = async (vipStatus: boolean, barberId?: string) => {
    setError("");
    setIsCreatingTicket(true);
    try {
      const data = await apiRequest<{ ticket: TicketDetails }>("/api/tickets", {
        method: "POST",
        body: JSON.stringify({
          phoneNumber,
          isVip: vipStatus,
          barberId,
        }),
      });
      setActiveTicket(data.ticket);
      setCurrentScreen("ticket");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de créer le ticket.");
    } finally {
      setIsCreatingTicket(false);
    }
  };

  const handleVIPChoice = (vipStatus: boolean) => {
    setIsVIP(vipStatus);
    if (vipStatus) {
      setCurrentScreen("vip");
    } else {
      void createTicket(false);
    }
  };

  const handleVIPBarberChoice = (barberId: string) => {
    void createTicket(true, barberId);
  };

  const handleJoinQueue = () => {
    setCurrentScreen("qrscan");
  };

  const handleBack = () => {
    setCurrentScreen("landing");
    setActiveTicket(null);
    setIsVIP(false);
    setPhoneNumber("");
    setError("");
  };

  const handleCancelTicket = async () => {
    if (!activeTicket) return;
    setError("");
    try {
      await apiRequest<{ ticket: TicketDetails }>(`/api/tickets/${activeTicket.id}/cancel`, {
        method: "POST",
      });
      handleBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'annuler le ticket.");
    }
  };

  return (
    <div className="min-h-screen">
      {currentScreen === "landing" && (
        <LandingPage onJoinQueue={handleJoinQueue} onScanQR={handleScanQR} />
      )}
      {currentScreen === "qrscan" && (
        <QRScanPage
          error={error}
          isSubmitting={isCreatingTicket}
          onBack={handleBack}
          onScanned={handleQRScanned}
          onVIPChoice={handleVIPChoice}
        />
      )}
      {currentScreen === "vip" && (
        <VIPSelection
          error={error}
          isSubmitting={isCreatingTicket}
          onBack={handleBack}
          onSelectBarber={handleVIPBarberChoice}
        />
      )}
      {currentScreen === "ticket" && activeTicket && (
        <TicketScreen
          ticketId={activeTicket.id}
          initialTicket={activeTicket}
          onBack={handleBack}
          onCancel={handleCancelTicket}
        />
      )}
      {currentScreen === "barber" && (
        <BarberDashboard onBack={handleBack} />
      )}
      {currentScreen === "admin" && <AdminDashboard onBack={handleBack} />}
      
      {currentScreen === "landing" && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
          <button
            onClick={() => setCurrentScreen("barber")}
            className="rounded-lg bg-accent/20 px-3 py-2 text-xs font-medium text-accent backdrop-blur-sm transition-all hover:bg-accent/30"
          >
            Voir tableau de bord coiffeur
          </button>
          <button
            onClick={() => setCurrentScreen("admin")}
            className="rounded-lg bg-accent/20 px-3 py-2 text-xs font-medium text-accent backdrop-blur-sm transition-all hover:bg-accent/30"
          >
            Voir tableau de bord admin
          </button>
        </div>
      )}
    </div>
  );
}
