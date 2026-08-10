import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';
import { ArrowLeft, Edit2, Calendar, Phone, Mail, Landmark, MapPin, Send, MessageSquare, AlertCircle } from 'lucide-react';

interface NoteCreator {
  id: string;
  name: string;
  email: string;
}

interface CustomerNote {
  id: string;
  content: string;
  createdAt: string;
  creator: NoteCreator;
}

interface Customer {
  id: string;
  name: string;
  mobile: string;
  email: string;
  businessName: string;
  gstNumber: string | null;
  customerType: 'RETAIL' | 'WHOLESALE' | 'DISTRIBUTOR';
  address: string;
  status: 'LEAD' | 'ACTIVE' | 'INACTIVE';
  followUpDate: string | null;
  createdAt: string;
  notes: CustomerNote[];
}

const CustomerDetail: React.FC = () => {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Note form state
  const [newNoteContent, setNewNoteContent] = useState('');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  const canEdit = user?.role === 'ADMIN' || user?.role === 'SALES';

  const fetchCustomerDetail = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await client.get(`/customers/${id}`);
      setCustomer(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch customer profile details.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCustomerDetail();
  }, [fetchCustomerDetail]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteContent.trim()) return;

    setIsSubmittingNote(true);
    setNoteError(null);
    try {
      const response = await client.post(`/customers/${id}/notes`, {
        content: newNoteContent,
      });
      // Append the new note to the top of the note list
      if (customer) {
        setCustomer({
          ...customer,
          notes: [response.data, ...customer.notes],
        });
      }
      setNewNoteContent('');
    } catch (err: any) {
      setNoteError(err.response?.data?.message || 'Failed to append note.');
    } finally {
      setIsSubmittingNote(false);
    }
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'LEAD': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'ACTIVE': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'INACTIVE': return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  const getTypeBadge = (type?: string) => {
    switch (type) {
      case 'RETAIL': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'WHOLESALE': return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
      case 'DISTRIBUTOR': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  const formatTimestamp = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Back and Edit Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/customers')}
              className="h-9 w-9 items-center justify-center flex rounded-lg border border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white">Customer Profile</h2>
              <p className="text-slate-400 text-xs mt-0.5">Unified ledger operations and communication feed</p>
            </div>
          </div>

          {canEdit && customer && (
            <button
              onClick={() => navigate(`/customers/${customer.id}/edit`)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 hover:bg-slate-800 px-4 py-2 font-semibold text-xs text-slate-300 hover:text-white transition-all cursor-pointer shadow"
            >
              <Edit2 className="h-3.5 w-3.5" />
              <span>Edit Details</span>
            </button>
          )}
        </div>

        {error ? (
          <div className="glass-card border-red-500/20 bg-red-950/20 rounded-xl p-8 text-center text-red-400 text-sm">
            {error}
          </div>
        ) : isLoading ? (
          <div className="glass-card rounded-xl p-12 flex flex-col items-center justify-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent"></div>
            <span className="text-slate-400 text-xs font-semibold">Loading profile information...</span>
          </div>
        ) : customer ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Column 1 & 2: Main Customer Information Cards */}
            <div className="lg:col-span-2 space-y-6">
              <div className="glass-card rounded-2xl p-6 md:p-8 space-y-6">
                <div>
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <h3 className="text-2xl font-bold text-white leading-tight">{customer.businessName}</h3>
                      <p className="text-xs text-purple-400 font-semibold mt-1">Contact: {customer.name}</p>
                    </div>
                    <div className="flex gap-2">
                      <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${getTypeBadge(customer.customerType)}`}>
                        {customer.customerType}
                      </span>
                      <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${getStatusBadge(customer.status)}`}>
                        {customer.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-900">
                  {/* Phone */}
                  <div className="flex gap-3">
                    <div className="h-10 w-10 shrink-0 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-center text-slate-400">
                      <Phone className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-500">Mobile Phone</span>
                      <span className="text-sm font-semibold text-slate-200">{customer.mobile}</span>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex gap-3">
                    <div className="h-10 w-10 shrink-0 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-center text-slate-400">
                      <Mail className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-500">Email Address</span>
                      <span className="text-sm font-semibold text-slate-200">{customer.email}</span>
                    </div>
                  </div>

                  {/* GST */}
                  <div className="flex gap-3">
                    <div className="h-10 w-10 shrink-0 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-center text-slate-400">
                      <Landmark className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-500">GST Registration</span>
                      <span className="text-sm font-semibold text-slate-200">{customer.gstNumber || 'Not Registered'}</span>
                    </div>
                  </div>

                  {/* Next Follow Up */}
                  <div className="flex gap-3">
                    <div className="h-10 w-10 shrink-0 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-center text-slate-400">
                      <Calendar className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-500">Next Follow-Up Date</span>
                      <span className="text-sm font-semibold text-slate-200">
                        {customer.followUpDate ? new Date(customer.followUpDate).toLocaleDateString(undefined, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        }) : 'No follow-up set'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Address details */}
                <div className="flex gap-3 pt-6 border-t border-slate-900">
                  <div className="h-10 w-10 shrink-0 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-center text-slate-400">
                    <MapPin className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-500">Operating Address</span>
                    <span className="text-sm text-slate-300 whitespace-pre-line leading-relaxed">{customer.address}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Column 3: Follow Up Notes Timeline */}
            <div className="space-y-6">
              <div className="glass-card rounded-2xl p-6 flex flex-col h-[580px]">
                <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2 shrink-0">
                  <MessageSquare className="h-4.5 w-4.5 text-purple-400" />
                  Follow-Up Feed
                </h3>

                {/* Add Note Section (Gated) */}
                {canEdit ? (
                  <form onSubmit={handleAddNote} className="mb-6 shrink-0 space-y-2">
                    {noteError && (
                      <div className="flex items-start gap-2 rounded border border-red-500/20 bg-red-950/20 p-2.5 text-xs text-red-400">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{noteError}</span>
                      </div>
                    )}
                    <div className="relative">
                      <textarea
                        rows={2}
                        value={newNoteContent}
                        onChange={(e) => setNewNoteContent(e.target.value)}
                        placeholder="Type follow-up log or notes..."
                        className="w-full bg-slate-900/60 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 transition-all placeholder:text-slate-500 resize-none pr-10"
                      />
                      <button
                        type="submit"
                        disabled={isSubmittingNote || !newNoteContent.trim()}
                        className="absolute right-2.5 bottom-3 text-purple-400 hover:text-purple-300 disabled:opacity-30 transition-colors cursor-pointer"
                      >
                        <Send className="h-4.5 w-4.5" />
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="rounded-lg border border-slate-900 bg-slate-950/40 p-3 text-center text-[10px] text-slate-500 mb-6 shrink-0">
                    Your role is view-only. You cannot post notes.
                  </div>
                )}

                {/* Timeline Feed */}
                <div className="flex-1 overflow-y-auto pr-1 space-y-4 scrollbar-thin">
                  {customer.notes.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-12">
                      <MessageSquare className="h-8 w-8 text-slate-600 mb-2" />
                      <div className="text-xs font-bold text-slate-400">No Logs Added</div>
                      <p className="text-[10px] text-slate-600 mt-0.5">Register follow-ups to track communication.</p>
                    </div>
                  ) : (
                    customer.notes.map((note) => (
                      <div key={note.id} className="bg-slate-900/30 border border-slate-850/60 rounded-xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className="font-bold text-slate-300">{note.creator?.name || 'Portal User'}</span>
                          <span className="text-slate-500">{formatTimestamp(note.createdAt)}</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed break-words whitespace-pre-wrap">
                          {note.content}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

          </div>
        ) : null}
      </div>
    </Layout>
  );
};

export default CustomerDetail;
