import { ObjectId, type Collection, type Db, type WithId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type {
  AdminOverview,
  Barber,
  BarberStatus,
  QueueTicket,
  ShopSettings,
  TicketDetails,
  TicketStatus,
} from "./types";

interface BarberDoc {
  name: string;
  image: string;
  specialty: string;
  rating: number;
  status: Exclude<BarberStatus, "busy">;
  createdAt: Date;
}

interface TicketDoc {
  ticketNumber: string;
  phoneNumber: string;
  barberId: ObjectId;
  barberName: string;
  isVip: boolean;
  status: TicketStatus;
  createdAt: Date;
  updatedAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  notificationSentAt?: Date;
}

interface CounterDoc {
  _id: string;
  seq: number;
}

interface SettingsDoc extends ShopSettings {
  _id: "default";
  updatedAt: Date;
}

function barbers(db: Db): Collection<BarberDoc> {
  return db.collection<BarberDoc>("barbers");
}

function tickets(db: Db): Collection<TicketDoc> {
  return db.collection<TicketDoc>("tickets");
}

function counters(db: Db): Collection<CounterDoc> {
  return db.collection<CounterDoc>("counters");
}

function settings(db: Db): Collection<SettingsDoc> {
  return db.collection<SettingsDoc>("settings");
}

const defaultSettings: ShopSettings = {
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
};

function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

function toObjectId(id: string) {
  if (!ObjectId.isValid(id)) {
    throw new Error("Invalid id.");
  }
  return new ObjectId(id);
}

function sortWaiting(a: WithId<TicketDoc>, b: WithId<TicketDoc>) {
  if (a.isVip !== b.isVip) return a.isVip ? -1 : 1;
  return a.createdAt.getTime() - b.createdAt.getTime();
}

function formatTime(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

async function ensureIndexes(db: Db) {
  await Promise.all([
    barbers(db).createIndex({ name: 1 }, { unique: true }),
    tickets(db).createIndex({ barberId: 1, status: 1, createdAt: 1 }),
    tickets(db).createIndex({ createdAt: 1 }),
  ]);
}

export async function ensureSeedData(db?: Db) {
  const database = db ?? (await getDb());
  await ensureIndexes(database);
  await settings(database).updateOne(
    { _id: "default" },
    { $setOnInsert: { ...defaultSettings, updatedAt: new Date() } },
    { upsert: true },
  );
}

export async function getSettings(): Promise<ShopSettings> {
  const db = await getDb();
  await ensureSeedData(db);
  const doc = await settings(db).findOne({ _id: "default" });
  return doc ?? defaultSettings;
}

export async function updateSettings(input: Partial<ShopSettings>): Promise<ShopSettings> {
  const db = await getDb();
  await ensureSeedData(db);
  const nextSettings: SettingsDoc = {
    _id: "default",
    ...defaultSettings,
    ...input,
    averageServiceMinutes: Math.max(1, Number(input.averageServiceMinutes ?? defaultSettings.averageServiceMinutes)),
    maxClientsPerBarber: Math.max(1, Number(input.maxClientsPerBarber ?? defaultSettings.maxClientsPerBarber)),
    updatedAt: new Date(),
  };
  await settings(db).replaceOne({ _id: "default" }, nextSettings, { upsert: true });
  return nextSettings;
}

async function nextTicketNumber(db: Db, isVip: boolean) {
  const key = `${new Date().toISOString().slice(0, 10)}:${isVip ? "vip" : "standard"}`;
  const result = await counters(db).findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  );
  const seq = result?.seq ?? 1;
  return isVip ? `VIP-${String(seq).padStart(3, "0")}` : `A-${String(seq).padStart(3, "0")}`;
}

async function getQueueScore(db: Db, barberId: ObjectId) {
  const activeCount = await tickets(db).countDocuments({
    barberId,
    status: { $in: ["vip_pending", "waiting", "serving"] },
  });
  return activeCount;
}

async function findAutoBarber(db: Db) {
  const docs = await barbers(db).find({ status: "available" }).toArray();
  const candidates = docs.length > 0 ? docs : await barbers(db).find({}).toArray();
  if (candidates.length === 0) throw new Error("No barber is configured.");

  const scored = await Promise.all(
    candidates.map(async (barber) => ({
      barber,
      score: await getQueueScore(db, barber._id),
    })),
  );
  scored.sort((a, b) => a.score - b.score || a.barber.createdAt.getTime() - b.barber.createdAt.getTime());
  return scored[0].barber;
}

async function promoteNextIfNeeded(db: Db, barberId: ObjectId) {
  const barber = await barbers(db).findOne({ _id: barberId });
  if (!barber || barber.status === "break") return;

  const serving = await tickets(db).findOne({ barberId, status: "serving" });
  if (serving) return;

  const waiting = (await tickets(db).find({ barberId, status: "waiting" }).toArray()).sort(sortWaiting);
  const next = waiting[0];
  if (!next) return;

  await tickets(db).updateOne(
    { _id: next._id },
    { $set: { status: "serving", startedAt: new Date(), updatedAt: new Date() } },
  );
}

function serializeQueueTicket(ticket: WithId<TicketDoc>): QueueTicket {
  return {
    id: ticket._id.toString(),
    ticketNumber: ticket.ticketNumber,
    phoneNumber: ticket.phoneNumber,
    isVip: ticket.isVip,
    status: ticket.status,
    timeJoined: formatTime(ticket.createdAt),
    barberName: ticket.barberName,
  };
}

async function serializeBarber(db: Db, barber: WithId<BarberDoc>): Promise<Barber> {
  await promoteNextIfNeeded(db, barber._id);
  const { start, end } = todayRange();
  const [current, waiting, todayClients] = await Promise.all([
    tickets(db).findOne({ barberId: barber._id, status: "serving" }),
    tickets(db).find({ barberId: barber._id, status: "waiting" }).toArray(),
    tickets(db).countDocuments({
      barberId: barber._id,
      createdAt: { $gte: start, $lt: end },
      status: { $ne: "cancelled" },
    }),
  ]);
  const orderedWaiting = waiting.sort(sortWaiting);

  return {
    id: barber._id.toString(),
    name: barber.name,
    image: barber.image,
    specialty: barber.specialty,
    rating: barber.rating,
    status: barber.status === "break" ? "break" : current ? "busy" : "available",
    currentTicket: current?.ticketNumber ?? "-",
    queueLength: orderedWaiting.length,
    queuePreview: orderedWaiting.slice(0, 5).map(serializeQueueTicket),
    todayClients,
  };
}

export async function getBarbers(): Promise<Barber[]> {
  const db = await getDb();
  await ensureSeedData(db);
  const docs = await barbers(db).find({}).sort({ createdAt: 1 }).toArray();
  return Promise.all(docs.map((barber) => serializeBarber(db, barber)));
}

export async function addBarber(input: { name: string; specialty: string; image?: string; rating: number }) {
  const db = await getDb();
  await ensureSeedData(db);
  const name = input.name.trim();
  const specialty = input.specialty.trim();
  if (!name || !specialty) {
    throw new Error("Name and specialty are required.");
  }
  const now = new Date();
  const result = await barbers(db).insertOne({
    name,
    specialty,
    image: input.image?.trim() || "",
    rating: Math.min(5, Math.max(0, Number(input.rating) || 0)),
    status: "available",
    createdAt: now,
  });
  const barber = await barbers(db).findOne({ _id: result.insertedId });
  if (!barber) throw new Error("Barber was not created.");
  return serializeBarber(db, barber);
}

export async function updateBarber(
  id: string,
  input: { name: string; specialty: string; image?: string; rating: number },
) {
  const db = await getDb();
  await ensureSeedData(db);
  const _id = toObjectId(id);
  const name = input.name.trim();
  const specialty = input.specialty.trim();
  if (!name || !specialty) {
    throw new Error("Name and specialty are required.");
  }

  const update = {
    name,
    specialty,
    image: input.image?.trim() || "",
    rating: Math.min(5, Math.max(0, Number(input.rating) || 0)),
  };

  const result = await barbers(db).updateOne({ _id }, { $set: update });
  if (result.matchedCount === 0) throw new Error("Barber not found.");

  await tickets(db).updateMany(
    { barberId: _id, status: { $in: ["vip_pending", "waiting", "serving"] } },
    { $set: { barberName: name, updatedAt: new Date() } },
  );

  const barber = await barbers(db).findOne({ _id });
  if (!barber) throw new Error("Barber not found.");
  return serializeBarber(db, barber);
}

export async function deleteBarber(id: string) {
  const db = await getDb();
  await ensureSeedData(db);
  const _id = toObjectId(id);
  const activeTickets = await tickets(db).countDocuments({
    barberId: _id,
    status: { $in: ["vip_pending", "waiting", "serving"] },
  });
  if (activeTickets > 0) {
    throw new Error("This barber still has active tickets.");
  }

  const result = await barbers(db).deleteOne({ _id });
  if (result.deletedCount === 0) throw new Error("Barber not found.");
  return { id };
}

export async function updateBarberStatus(id: string, status: Exclude<BarberStatus, "busy">) {
  const db = await getDb();
  const _id = toObjectId(id);
  await barbers(db).updateOne({ _id }, { $set: { status } });
  if (status === "available") {
    await promoteNextIfNeeded(db, _id);
  }
  const barber = await barbers(db).findOne({ _id });
  if (!barber) throw new Error("Barber not found.");
  return serializeBarber(db, barber);
}

export async function createTicket(input: {
  phoneNumber: string;
  isVip: boolean;
  barberId?: string;
}) {
  const db = await getDb();
  await ensureSeedData(db);
  const barber = input.barberId
    ? await barbers(db).findOne({ _id: toObjectId(input.barberId) })
    : await findAutoBarber(db);

  if (!barber) throw new Error("Barber not found.");

  const now = new Date();
  const ticketNumber = await nextTicketNumber(db, input.isVip);
  const result = await tickets(db).insertOne({
    ticketNumber,
    phoneNumber: input.phoneNumber,
    barberId: barber._id,
    barberName: barber.name,
    isVip: input.isVip,
    status: input.isVip ? "vip_pending" : "waiting",
    createdAt: now,
    updatedAt: now,
  });

  if (!input.isVip) {
    await promoteNextIfNeeded(db, barber._id);
  }
  return getTicketDetails(result.insertedId.toString());
}

export async function getTicketDetails(id: string): Promise<TicketDetails> {
  const db = await getDb();
  const _id = toObjectId(id);
  const ticket = await tickets(db).findOne({ _id });
  if (!ticket) throw new Error("Ticket not found.");

  await promoteNextIfNeeded(db, ticket.barberId);
  const refreshed = await tickets(db).findOne({ _id });
  if (!refreshed) throw new Error("Ticket not found.");

  const [currentServing, waiting] = await Promise.all([
    tickets(db).findOne({ barberId: refreshed.barberId, status: "serving" }),
    tickets(db).find({ barberId: refreshed.barberId, status: "waiting" }).toArray(),
  ]);
  const shopSettings = await getSettings();

  const ordered = waiting.sort(sortWaiting);
  const ownIndex = ordered.findIndex((item) => item._id.equals(refreshed._id));
  const peopleAhead =
    refreshed.status === "vip_pending"
      ? 0
      : refreshed.status === "serving"
      ? 0
      : ownIndex >= 0
        ? ownIndex + (currentServing ? 1 : 0)
        : 0;
  const estimatedWait =
    refreshed.status === "vip_pending" ||
    refreshed.status === "serving" ||
    refreshed.status === "completed" ||
    refreshed.status === "cancelled"
      ? 0
      : peopleAhead * shopSettings.averageServiceMinutes;

  if (
    refreshed.status === "waiting" &&
    peopleAhead > 0 &&
    peopleAhead <= 2 &&
    !refreshed.notificationSentAt
  ) {
    await tickets(db).updateOne(
      { _id: refreshed._id },
      { $set: { notificationSentAt: new Date(), updatedAt: new Date() } },
    );
  }

  const latest = await tickets(db).findOne({ _id: refreshed._id });

  return {
    id: refreshed._id.toString(),
    ticketNumber: refreshed.ticketNumber,
    phoneNumber: refreshed.phoneNumber,
    barberId: refreshed.barberId.toString(),
    barberName: refreshed.barberName,
    isVip: refreshed.isVip,
    status: refreshed.status,
    currentServing: currentServing?.ticketNumber ?? "-",
    peopleAhead,
    estimatedWait,
    notificationSentAt: latest?.notificationSentAt?.toISOString(),
    createdAt: refreshed.createdAt.toISOString(),
  };
}

export async function approveVipTicket(id: string) {
  const db = await getDb();
  const _id = toObjectId(id);
  const ticket = await tickets(db).findOne({ _id, status: "vip_pending" });
  if (!ticket) throw new Error("Pending VIP ticket not found.");

  await tickets(db).updateOne(
    { _id },
    { $set: { status: "waiting", updatedAt: new Date() } },
  );
  await promoteNextIfNeeded(db, ticket.barberId);
  return getTicketDetails(id);
}

export async function rejectVipTicket(id: string) {
  const db = await getDb();
  const _id = toObjectId(id);
  const ticket = await tickets(db).findOne({ _id, status: "vip_pending" });
  if (!ticket) throw new Error("Pending VIP ticket not found.");

  await tickets(db).updateOne(
    { _id },
    { $set: { status: "cancelled", updatedAt: new Date(), completedAt: new Date() } },
  );
  return getTicketDetails(id);
}

export async function cancelTicket(id: string) {
  const db = await getDb();
  const _id = toObjectId(id);
  const ticket = await tickets(db).findOne({ _id });
  if (!ticket) throw new Error("Ticket not found.");
  await tickets(db).updateOne(
    { _id },
    { $set: { status: "cancelled", updatedAt: new Date(), completedAt: new Date() } },
  );
  await promoteNextIfNeeded(db, ticket.barberId);
  return getTicketDetails(id);
}

export async function getBarberQueue(id: string) {
  const db = await getDb();
  const _id = toObjectId(id);
  await promoteNextIfNeeded(db, _id);
  const barber = await barbers(db).findOne({ _id });
  if (!barber) throw new Error("Barber not found.");
  const [summary, queue] = await Promise.all([
    serializeBarber(db, barber),
    tickets(db).find({ barberId: _id, status: "waiting" }).toArray(),
  ]);
  return {
    barber: summary,
    queue: queue.sort(sortWaiting).map(serializeQueueTicket),
  };
}

export async function callNextClient(barberId: string) {
  const db = await getDb();
  const _id = toObjectId(barberId);
  const current = await tickets(db).findOne({ barberId: _id, status: "serving" });
  if (current) {
    await tickets(db).updateOne(
      { _id: current._id },
      { $set: { status: "completed", completedAt: new Date(), updatedAt: new Date() } },
    );
  }
  await promoteNextIfNeeded(db, _id);
  return getBarberQueue(barberId);
}

export async function markNoShow(ticketId: string) {
  const db = await getDb();
  const _id = toObjectId(ticketId);
  const ticket = await tickets(db).findOne({ _id });
  if (!ticket) throw new Error("Ticket not found.");
  await tickets(db).updateOne(
    { _id },
    { $set: { status: "no_show", completedAt: new Date(), updatedAt: new Date() } },
  );
  await promoteNextIfNeeded(db, ticket.barberId);
  return getBarberQueue(ticket.barberId.toString());
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const db = await getDb();
  const { start, end } = todayRange();
  const barberList = await getBarbers();
  const shopSettings = await getSettings();
  const totalClients = await tickets(db).countDocuments({
    createdAt: { $gte: start, $lt: end },
    status: { $ne: "cancelled" },
  });
  const pendingVipDocs = await tickets(db)
    .find({ status: "vip_pending" })
    .sort({ createdAt: 1 })
    .toArray();

  const peopleWaiting = barberList.reduce((sum, barber) => sum + barber.queueLength, 0);
  return {
    barbers: barberList,
    pendingVipTickets: await Promise.all(
      pendingVipDocs.map((ticket) => getTicketDetails(ticket._id.toString())),
    ),
    stats: {
      totalClients,
      avgWaitTime: `${shopSettings.averageServiceMinutes * Math.max(1, Math.ceil(peopleWaiting / Math.max(1, barberList.length)))} min`,
      activeBarbers: barberList.filter((barber) => barber.status !== "break").length,
      peopleWaiting,
    },
    settings: shopSettings,
  };
}
