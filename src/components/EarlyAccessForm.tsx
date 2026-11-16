import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, LogIn, UserCheck } from 'lucide-react';
import { InquiryRecord, SECTOR_REGISTRY } from '../data/arkRegistry';
import { useAuth } from '../contexts/AuthContext';
import { saveInquiryToFirestore } from '../lib/arkFirestore';

export const EarlyAccessForm: React.FC = () => {
  const { user, signingIn, signInWithGoogle } = useAuth();
  const [name, setName] = useState(user?.displayName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [interestType, setInterestType] = useState('Home AI Router Pilot');
  const [sectorFocus, setSectorFocus] = useState('All 8 Sectors');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    inquiry: InquiryRecord;
    syncedToAccount: boolean;
  } | null>(null);

  useEffect(() => {
    if (user?.displayName && !name.trim()) {
      setName(user.displayName);
    }
    if (user?.email && !email.trim()) {
      setEmail(user.email);
    }
  }, [user, name, email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (name.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/ark/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          interestType,
          sectorFocus,
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Submission failed.');
      }

      const inquiry = data.inquiry as InquiryRecord;
      let syncedToAccount = false;

      if (user && user.emailVerified) {
        try {
          await saveInquiryToFirestore(user.uid, inquiry);
          syncedToAccount = true;
        } catch (fireErr) {
          console.error('Unable to sync inquiry to Firestore:', fireErr);
        }
      }

      setConfirmation({ inquiry, syncedToAccount });
      setName(user?.displayName ?? '');
      setEmail(user?.email ?? '');
      setNotes('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignInAndPrefill = async () => {
    const signedUser = await signInWithGoogle();
    if (signedUser) {
      if (!name.trim() && signedUser.displayName) setName(signedUser.displayName);
      if (!email.trim() && signedUser.email) setEmail(signedUser.email);
    }
  };

  const handleSyncPendingInquiry = async () => {
    if (!confirmation) return;
    const signedUser = await signInWithGoogle();
    if (signedUser && signedUser.emailVerified) {
      try {
        await saveInquiryToFirestore(signedUser.uid, confirmation.inquiry);
        setConfirmation((prev) => (prev ? { ...prev, syncedToAccount: true } : prev));
      } catch (err) {
        console.error('Failed saving pending inquiry to account:', err);
      }
    }
  };

  return (
    <section id="early-access" className="py-24 lg:py-32 bg-white border-t border-black/[0.06]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center space-y-4">
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#555555]">
            Early Access
          </p>
          <div className="w-12 h-px bg-[#111111]/25 mx-auto" aria-hidden="true" />
          <h2 className="text-4xl sm:text-5xl font-normal tracking-[-0.015em] text-[#111111] [text-wrap:balance]">
            Reserve your ARK AI Router.
          </h2>
          <p className="text-lg text-[#555555] max-w-2xl mx-auto leading-relaxed">
            Join the residential Matter router pilot or integrate your startup hardware and enterprise services into the ARK network.
          </p>
        </div>

        <div className="rounded-3xl bg-[#F5F5F7] border border-black/[0.06] p-6 sm:p-10">
          {confirmation ? (
            <div className="py-8 text-center space-y-5">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-medium text-[#111111]">
                  Reservation Logged ({confirmation.inquiry.inquiryId})
                </h3>
                <p className="text-sm text-[#555555] max-w-md mx-auto leading-relaxed">
                  Recorded for{' '}
                  <span className="font-semibold text-[#111111]">{confirmation.inquiry.email}</span> at{' '}
                  <span className="font-mono text-xs">{confirmation.inquiry.submittedAtUtc}</span>. Our onboarding team will follow up shortly.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {!confirmation.syncedToAccount && !user && (
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={handleSyncPendingInquiry}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-[#111111] hover:bg-[#2A2A2A] rounded-full transition-colors disabled:opacity-60"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    {signingIn ? 'Connecting...' : 'Sign in with Google to Link Reservation'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setConfirmation(null)}
                  className="px-5 py-2.5 text-xs font-medium text-[#111111] bg-white border border-black/15 hover:border-[#111111] rounded-full transition-colors"
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Optional Google Account Link Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-black/[0.08]">
                {user ? (
                  <div className="inline-flex items-center gap-2 text-xs text-[#111111]">
                    <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>
                      Signed in as <strong className="font-medium">{user.email}</strong>
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-[#555555]">
                    Sign in with Google to link your router reservation to your ARK account.
                  </span>
                )}
                {!user && (
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={handleSignInAndPrefill}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-[#111111] bg-white border border-black/15 hover:border-[#111111] rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    {signingIn ? 'Signing in...' : 'Sign in with Google'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ark-contact-name" className="block text-xs font-medium text-[#111111] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="ark-contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Mercer"
                    className="w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-sm text-[#111111] placeholder:text-[#555555]/60 focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ark-contact-email" className="block text-xs font-medium text-[#111111] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="ark-contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@company.com"
                    className="w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-sm text-[#111111] placeholder:text-[#555555]/60 focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ark-interest-type" className="block text-xs font-medium text-[#111111] mb-1.5">
                    Deployment Interest
                  </label>
                  <select
                    id="ark-interest-type"
                    value={interestType}
                    onChange={(e) => setInterestType(e.target.value)}
                    className="w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    <option value="Home AI Router Pilot">Home AI Router Pilot</option>
                    <option value="Startup Hardware / Matter Integration">
                      Startup Hardware / Matter Integration
                    </option>
                    <option value="Enterprise Multi-Sector Operations">
                      Enterprise Multi-Sector Operations
                    </option>
                    <option value="Legal & Compliance Governance Brief">
                      Legal &amp; Compliance Governance Brief
                    </option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ark-sector-focus" className="block text-xs font-medium text-[#111111] mb-1.5">
                    Primary Sector Focus
                  </label>
                  <select
                    id="ark-sector-focus"
                    value={sectorFocus}
                    onChange={(e) => setSectorFocus(e.target.value)}
                    className="w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    <option value="All 8 Sectors">All 8 Sectors (Full Ecosystem)</option>
                    {SECTOR_REGISTRY.map((s) => (
                      <option key={s.id} value={`${s.name} (${s.codename})`}>
                        {s.name} ({s.codename})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ark-contact-notes" className="block text-xs font-medium text-[#111111] mb-1.5">
                  Connected Devices or Goals (Optional)
                </label>
                <textarea
                  id="ark-contact-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share which Matter devices, home systems, or service sectors you want ARK to connect..."
                  className="w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-sm text-[#111111] placeholder:text-[#555555]/60 focus:border-[#111111] focus:outline-none"
                />
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 text-xs text-red-600">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-[#555555]">
                  Used strictly to schedule your ARK onboarding brief.
                </span>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-7 py-3 text-xs font-medium text-white bg-[#111111] hover:bg-[#2A2A2A] rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {isSubmitting ? 'Submitting...' : 'Reserve Router'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
