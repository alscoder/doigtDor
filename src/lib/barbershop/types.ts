export type BarberStatus = "available" | "busy" | "break";
export type TicketStatus =
  | "vip_pending"
  | "waiting"
  | "serving"
  | "completed"
  | "cancelled"
  | "no_show";

export interface Barber {
  id: string;
  name: string;
  image: string;
  specialty: string;
  rating: number;
  status: BarberStatus;
  currentTicket: string;
  queueLength: number;
  queuePreview: QueueTicket[];
  todayClients: number;
}

export interface QueueTicket {
  id: string;
  ticketNumber: string;
  phoneNumber: string;
  isVip: boolean;
  status: TicketStatus;
  timeJoined: string;
  barberName?: string;
}

export interface TicketDetails {
  id: string;
  ticketNumber: string;
  phoneNumber: string;
  barberId: string;
  barberName: string;
  isVip: boolean;
  status: TicketStatus;
  currentServing: string;
  peopleAhead: number;
  estimatedWait: number;
  notificationSentAt?: string;
  createdAt?: string;
}

export interface AdminOverview {
  barbers: Barber[];
  pendingVipTickets: TicketDetails[];
  settings: ShopSettings;
  stats: {
    totalClients: number;
    avgWaitTime: string;
    activeBarbers: number;
    peopleWaiting: number;
  };
}

export interface ShopSettings {
  shopName: string;
  address: string;
  openingTime: string;
  closingTime: string;
  averageServiceMinutes: number;
  maxClientsPerBarber: number;
  automaticQueue: boolean;
  smsNotifications: boolean;
  emailNotifications: boolean;
  soundAlerts: boolean;
  language: string;
  timezone: string;
}
