"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Input, Button, Pagination } from "@roketid/windmill-react-ui";
import {
  Users,
  Search,
  Trash2,
  Eye,
  Loader2,
  X,
  Phone,
  Mail,
  Calendar,
  Hash,
  Send,
  Sparkles,
  Footprints,
  ShieldAlert,
  UsersRound,
  Shirt,
} from "lucide-react";
import toast from "react-hot-toast";

import Layout from "../containers/Layout";
import PageTitle from "../components/Typography/PageTitle";
import api from "../../lib/api";

// ─── Brand color ────────────────────────────────────────────────────────────
const BRAND = "#8892E7";

// ─── Types ────────────────────────────────────────────────────────────────────

type Attending = "Yes" | "Maybe";

type LivingRoomRegistration = {
  id: number;
  referenceNumber: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  ageRange: string;
  gender: string;
  description: string;
  attending: Attending;
  hearAbout: string;
  photoConsent: "Yes" | "No";
  createdAt: string;
};

type AwarenessWalkRegistration = {
  id: number;
  referenceNumber: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  ageRange: string;
  registeringAs: string;
  groupName: string | null;
  attending: Attending;
  emergencyContactName: string;
  emergencyContactPhone: string;
  medicalConditions: string;
  tshirtSize: string;
  createdAt: string;
};

type EventTab = "livingRoom" | "awarenessWalk";

type ApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
};

const ITEMS_PER_PAGE = 10;

const EVENT_ENDPOINTS: Record<EventTab, string> = {
  livingRoom: "/events/living-room-conversation/registrations",
  awarenessWalk: "/events/awareness-walk/registrations",
};

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatDate(dateString: string) {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AttendingBadge({ status }: { status: Attending }) {
  return (
    <span
      className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase"
      style={
        status === "Yes"
          ? { backgroundColor: `${BRAND}20`, color: BRAND }
          : { backgroundColor: "#fef3c7", color: "#92400e" }
      }
    >
      {status}
    </span>
  );
}

function DetailItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
      <div className="text-gray-400 dark:text-gray-500 mt-0.5">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</p>
        <p className="text-sm font-semibold text-gray-900 dark:text-white break-words">{value}</p>
      </div>
    </div>
  );
}

// ─── View Details Modal ─────────────────────────────────────────────────────

function ViewDetailsModal({
  isOpen,
  onClose,
  tab,
  livingRoomRow,
  walkRow,
}: {
  isOpen: boolean;
  onClose: () => void;
  tab: EventTab;
  livingRoomRow: LivingRoomRegistration | null;
  walkRow: AwarenessWalkRegistration | null;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-gray-800 shadow-2xl border border-gray-100 dark:border-gray-700 animate-slideUp">
        <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-700 sticky top-0 z-10 bg-white dark:bg-gray-800">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Registration Details</h3>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                {tab === "livingRoom" ? "The Living Room Conversation" : "Awareness Walk"}
              </p>
            </div>
            <button
              onClick={onClose}
              className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {tab === "livingRoom" && livingRoomRow && (
            <>
              <div className="pb-4 border-b border-gray-100 dark:border-gray-700">
                <h4 className="text-lg font-bold text-gray-900 dark:text-white">{livingRoomRow.fullName}</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">{livingRoomRow.referenceNumber}</p>
                <div className="mt-2">
                  <AttendingBadge status={livingRoomRow.attending} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <DetailItem icon={<Mail className="w-4 h-4" />} label="Email" value={livingRoomRow.email} />
                <DetailItem icon={<Phone className="w-4 h-4" />} label="Phone" value={livingRoomRow.phoneNumber} />
                <DetailItem icon={<Calendar className="w-4 h-4" />} label="Age Range" value={livingRoomRow.ageRange} />
                <DetailItem icon={<Users className="w-4 h-4" />} label="Gender" value={livingRoomRow.gender} />
                <DetailItem icon={<Hash className="w-4 h-4" />} label="Describes them as" value={livingRoomRow.description} />
                <DetailItem icon={<Hash className="w-4 h-4" />} label="Heard about it via" value={livingRoomRow.hearAbout} />
                <DetailItem icon={<ShieldAlert className="w-4 h-4" />} label="Photo/video consent" value={livingRoomRow.photoConsent} />
                <DetailItem icon={<Calendar className="w-4 h-4" />} label="Registered" value={formatDate(livingRoomRow.createdAt)} />
              </div>
            </>
          )}

          {tab === "awarenessWalk" && walkRow && (
            <>
              <div className="pb-4 border-b border-gray-100 dark:border-gray-700">
                <h4 className="text-lg font-bold text-gray-900 dark:text-white">{walkRow.fullName}</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">{walkRow.referenceNumber}</p>
                <div className="mt-2">
                  <AttendingBadge status={walkRow.attending} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <DetailItem icon={<Mail className="w-4 h-4" />} label="Email" value={walkRow.email} />
                <DetailItem icon={<Phone className="w-4 h-4" />} label="Phone" value={walkRow.phoneNumber} />
                <DetailItem icon={<Calendar className="w-4 h-4" />} label="Age Range" value={walkRow.ageRange} />
                <DetailItem icon={<UsersRound className="w-4 h-4" />} label="Registering as" value={walkRow.registeringAs} />
                {walkRow.groupName && (
                  <DetailItem icon={<UsersRound className="w-4 h-4" />} label="Group / School / Org" value={walkRow.groupName} />
                )}
                <DetailItem icon={<Shirt className="w-4 h-4" />} label="T-Shirt Size" value={walkRow.tshirtSize} />
                <DetailItem icon={<Calendar className="w-4 h-4" />} label="Registered" value={formatDate(walkRow.createdAt)} />
              </div>

              <div>
                <h5 className="text-sm font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4" />
                  Emergency Information
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <DetailItem icon={<Phone className="w-4 h-4" />} label="Emergency Contact Name" value={walkRow.emergencyContactName} />
                  <DetailItem icon={<Phone className="w-4 h-4" />} label="Emergency Contact Phone" value={walkRow.emergencyContactPhone} />
                </div>
                <div className="mt-3">
                  <DetailItem icon={<ShieldAlert className="w-4 h-4" />} label="Medical Conditions" value={walkRow.medicalConditions} />
                </div>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-b-3xl sticky bottom-0">
          <Button
            onClick={onClose}
            style={{ backgroundColor: BRAND }}
            className="w-full rounded-2xl h-12 border-0 hover:opacity-90"
          >
            <span className="font-bold">Close</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function RegistrationManagementPage() {
  const [tab, setTab] = useState<EventTab>("livingRoom");

  const [livingRoomRows, setLivingRoomRows] = useState<LivingRoomRegistration[]>([]);
  const [walkRows, setWalkRows] = useState<AwarenessWalkRegistration[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [deleteConfirm, setDeleteConfirm] = useState<{ tab: EventTab; id: number } | null>(null);
  const [resendingId, setResendingId] = useState<number | null>(null);

  const [viewingLivingRoom, setViewingLivingRoom] = useState<LivingRoomRegistration | null>(null);
  const [viewingWalk, setViewingWalk] = useState<AwarenessWalkRegistration | null>(null);

  // ── Fetch both lists once ────────────────────────────────────────────────

  async function fetchAll() {
    try {
      setLoading(true);
      const [lrRes, awRes] = await Promise.all([
        api.get<ApiSuccess<LivingRoomRegistration[]>>(EVENT_ENDPOINTS.livingRoom),
        api.get<ApiSuccess<AwarenessWalkRegistration[]>>(EVENT_ENDPOINTS.awarenessWalk),
      ]);
      setLivingRoomRows(lrRes.data.data || []);
      setWalkRows(awRes.data.data || []);
    } catch (err) {
      toast.error("Failed to load registrations");
      setLivingRoomRows([]);
      setWalkRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAll();
  }, []);

  useEffect(() => {
    setSearchQuery("");
    setCurrentPage(1);
  }, [tab]);

  // ── Search + pagination (scoped to active tab) ──────────────────────────

  const filteredLivingRoom = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return livingRoomRows;
    return livingRoomRows.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.phoneNumber.includes(q) ||
        r.referenceNumber.toLowerCase().includes(q)
    );
  }, [livingRoomRows, searchQuery]);

  const filteredWalk = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return walkRows;
    return walkRows.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.phoneNumber.includes(q) ||
        r.referenceNumber.toLowerCase().includes(q)
    );
  }, [walkRows, searchQuery]);

  const activeFiltered = tab === "livingRoom" ? filteredLivingRoom : filteredWalk;

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return activeFiltered.slice(start, start + ITEMS_PER_PAGE);
  }, [activeFiltered, currentPage]);

  const totalPages = Math.ceil(activeFiltered.length / ITEMS_PER_PAGE);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(Math.max(1, totalPages));
    }
  }, [currentPage, totalPages]);

  // ── Actions ───────────────────────────────────────────────────────────────

  async function handleResendTicket(row: LivingRoomRegistration | AwarenessWalkRegistration) {
    try {
      setResendingId(row.id);
      const endpoint = `${EVENT_ENDPOINTS[tab]}/${row.id}/resend-ticket`;
      const { data } = await api.post<ApiSuccess<null>>(endpoint);
      toast.success(data.message || "Ticket resent successfully!");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to resend ticket. Please try again.");
    } finally {
      setResendingId(null);
    }
  }

  async function handleDelete(targetTab: EventTab, id: number) {
    try {
      await api.delete(`${EVENT_ENDPOINTS[targetTab]}/${id}`);
      toast.success("Registration deleted successfully!");
      if (targetTab === "livingRoom") {
        setLivingRoomRows((prev) => prev.filter((r) => r.id !== id));
      } else {
        setWalkRows((prev) => prev.filter((r) => r.id !== id));
      }
      setDeleteConfirm(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to delete registration");
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <Layout>
      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { transform: translateY(40px) scale(0.98); opacity: 0; }
          to { transform: translateY(0) scale(1); opacity: 1; }
        }
        .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
        .animate-slideUp { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
      `}</style>

      <div className="mb-6 sm:mb-8">
        <PageTitle>High on Life — Registrations</PageTitle>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
          View, resend tickets for, or remove registrations from either event.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          type="button"
          onClick={() => setTab("livingRoom")}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold border-2 transition-colors"
          style={
            tab === "livingRoom"
              ? { borderColor: BRAND, backgroundColor: `${BRAND}1A`, color: BRAND }
              : { borderColor: "transparent" }
          }
        >
          <Sparkles className="w-4 h-4" />
          Living Room Conversation
          <span className="text-xs opacity-70">({livingRoomRows.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("awarenessWalk")}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold border-2 transition-colors"
          style={
            tab === "awarenessWalk"
              ? { borderColor: BRAND, backgroundColor: `${BRAND}1A`, color: BRAND }
              : { borderColor: "transparent" }
          }
        >
          <Footprints className="w-4 h-4" />
          Awareness Walk
          <span className="text-xs opacity-70">({walkRows.length})</span>
        </button>
      </div>

      {/* Search */}
      <div className="rounded-3xl bg-white dark:bg-gray-800 border-2 border-gray-100 dark:border-gray-700 shadow-xl p-6 mb-8">
        <div className="relative">
          <Input
            className="pl-12 h-14 rounded-2xl border-2 border-gray-200 dark:border-gray-600 shadow-sm text-base font-semibold"
            placeholder="Search by name, email, phone, or reference number..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
          <div className="absolute inset-y-0 left-0 flex items-center ml-4 text-gray-400 pointer-events-none">
            <Search className="w-5 h-5" />
          </div>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute inset-y-0 right-0 flex items-center mr-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        <div className="mt-3 text-sm text-gray-500 dark:text-gray-400">
          {loading ? "Loading..." : `${activeFiltered.length} registration${activeFiltered.length === 1 ? "" : "s"}`}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-3xl bg-white dark:bg-gray-800 border-2 border-gray-100 dark:border-gray-700 shadow-xl overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[1000px]">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide font-bold text-gray-600 dark:text-gray-400 border-b-2 border-gray-200 dark:border-gray-700">
                <th className="py-4 px-4">#</th>
                <th className="py-4 px-4">Reference</th>
                <th className="py-4 px-4">Full Name</th>
                <th className="py-4 px-4">Email</th>
                <th className="py-4 px-4">Phone</th>
                {tab === "livingRoom" ? (
                  <>
                    <th className="py-4 px-4">Gender</th>
                    <th className="py-4 px-4">Age Range</th>
                  </>
                ) : (
                  <>
                    <th className="py-4 px-4">Registering As</th>
                    <th className="py-4 px-4">T-Shirt</th>
                  </>
                )}
                <th className="py-4 px-4">Attending</th>
                <th className="py-4 px-4">Registered</th>
                <th className="py-4 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto" style={{ color: BRAND }} />
                    <p className="mt-4 font-semibold">Loading registrations...</p>
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                    <Users className="w-12 h-12 mx-auto text-gray-400" />
                    <p className="mt-4 font-semibold">
                      {searchQuery ? "No matching registrations found" : "No registrations yet"}
                    </p>
                  </td>
                </tr>
              ) : tab === "livingRoom" ? (
                (paginated as LivingRoomRegistration[]).map((row, index) => (
                  <tr
                    key={row.id}
                    className="border-b border-gray-100 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                  >
                    <td className="py-4 px-4 font-medium text-gray-400">
                      {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                    </td>
                    <td className="py-4 px-4 font-mono text-xs font-bold">{row.referenceNumber}</td>
                    <td className="py-4 px-4 font-bold whitespace-nowrap">{row.fullName}</td>
                    <td className="py-4 px-4 text-xs truncate max-w-[160px]">{row.email}</td>
                    <td className="py-4 px-4 text-xs">{row.phoneNumber}</td>
                    <td className="py-4 px-4 text-xs">{row.gender}</td>
                    <td className="py-4 px-4 text-xs">{row.ageRange}</td>
                    <td className="py-4 px-4">
                      <AttendingBadge status={row.attending} />
                    </td>
                    <td className="py-4 px-4 text-xs">{formatDate(row.createdAt)}</td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setViewingLivingRoom(row)}
                          className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                          style={{ color: BRAND }}
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleResendTicket(row)}
                          disabled={resendingId === row.id}
                          className="p-2 rounded-xl text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors disabled:opacity-40"
                          title="Resend Ticket"
                        >
                          {resendingId === row.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => setDeleteConfirm({ tab: "livingRoom", id: row.id })}
                          className="p-2 rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                (paginated as AwarenessWalkRegistration[]).map((row, index) => (
                  <tr
                    key={row.id}
                    className="border-b border-gray-100 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                  >
                    <td className="py-4 px-4 font-medium text-gray-400">
                      {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                    </td>
                    <td className="py-4 px-4 font-mono text-xs font-bold">{row.referenceNumber}</td>
                    <td className="py-4 px-4 font-bold whitespace-nowrap">{row.fullName}</td>
                    <td className="py-4 px-4 text-xs truncate max-w-[160px]">{row.email}</td>
                    <td className="py-4 px-4 text-xs">{row.phoneNumber}</td>
                    <td className="py-4 px-4 text-xs max-w-[140px] truncate">{row.registeringAs}</td>
                    <td className="py-4 px-4 text-xs">{row.tshirtSize}</td>
                    <td className="py-4 px-4">
                      <AttendingBadge status={row.attending} />
                    </td>
                    <td className="py-4 px-4 text-xs">{formatDate(row.createdAt)}</td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setViewingWalk(row)}
                          className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                          style={{ color: BRAND }}
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleResendTicket(row)}
                          disabled={resendingId === row.id}
                          className="p-2 rounded-xl text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors disabled:opacity-40"
                          title="Resend Ticket"
                        >
                          {resendingId === row.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => setDeleteConfirm({ tab: "awarenessWalk", id: row.id })}
                          className="p-2 rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && activeFiltered.length > 0 && (
          <div className="p-4 border-t border-gray-100 dark:border-gray-700">
            <Pagination
              totalResults={activeFiltered.length}
              resultsPerPage={ITEMS_PER_PAGE}
              onChange={setCurrentPage}
              label="Registrations navigation"
            />
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-gray-800 shadow-2xl border border-gray-100 dark:border-gray-700 p-6 animate-slideUp">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Confirm Delete</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Are you sure you want to delete this registration? This action cannot be undone, and
              will free up a spot toward the event's capacity.
            </p>
            <div className="flex gap-3 mt-6">
              <Button
                layout="outline"
                className="rounded-2xl h-12 flex-1 border-2"
                onClick={() => setDeleteConfirm(null)}
              >
                Cancel
              </Button>
              <Button
                className="rounded-2xl h-12 flex-1 bg-red-600 border-0 hover:bg-red-700"
                onClick={() => handleDelete(deleteConfirm.tab, deleteConfirm.id)}
              >
                <span className="font-bold">Delete</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      <ViewDetailsModal
        isOpen={!!viewingLivingRoom || !!viewingWalk}
        onClose={() => {
          setViewingLivingRoom(null);
          setViewingWalk(null);
        }}
        tab={tab}
        livingRoomRow={viewingLivingRoom}
        walkRow={viewingWalk}
      />

      <div className="pb-20" />
    </Layout>
  );
}