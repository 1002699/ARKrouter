import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { SECTOR_REGISTRY } from '../data/arkRegistry';

export const EarlyAccessForm: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [interestType, setInterestType] = useState('Home AI Router Pilot');
  const [sectorFocus, setSectorFocus] = useState('All 8 Sectors');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    inquiryId: string;
    submittedAtUtc: string;
    email: string;
  } | null>(null);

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
      setConfirmation({
        inquiryId: data.inquiry.inquiryId,
        submittedAtUtc: data.inquiry.submittedAtUtc,
        email: data.inquiry.email,
      });
      setName('');
      setEmail('');
      setNotes('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="early-access" className="py-24 lg:py-32 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center space-y-3">
          <p className="text-xs font-semibold text-[#0071E3] tracking-wide">Early Access</p>
          <h2 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#1D1D1F] [text-wrap:balance]">
            Reserve your ARK AI Router.
          </h2>
          <p className="text-lg text-[#6E6E73] max-w-2xl mx-auto leading-relaxed">
            Join the residential Matter router pilot or integrate your startup hardware and enterprise services into the ARK network.
          </p>
        </div>

        <div className="rounded-3xl bg-[#F5F5F7] p-6 sm:p-10">
          {confirmation ? (
            <div className="py-8 text-center space-y-4">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-semibold text-[#1D1D1F]">
                Reservation Logged ({confirmation.inquiryId})
              </h3>
              <p className="text-sm text-[#6E6E73] max-w-md mx-auto leading-relaxed">
                Recorded for <span className="font-semibold text-[#1D1D1F]">{confirmation.email}</span> at{' '}
                <span className="font-mono text-xs">{confirmation.submittedAtUtc}</span>. Our onboarding team will follow up shortly.
              </p>
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="px-5 py-2.5 text-xs font-semibold text-[#1D1D1F] bg-white hover:bg-white/80 rounded-full transition-colors"
              >
                Submit Another Request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ark-contact-name" className="block text-xs font-semibold text-[#1D1D1F] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="ark-contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Mercer"
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ark-contact-email" className="block text-xs font-semibold text-[#1D1D1F] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="ark-contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@company.com"
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ark-interest-type" className="block text-xs font-semibold text-[#1D1D1F] mb-1.5">
                    Deployment Interest
                  </label>
                  <select
                    id="ark-interest-type"
                    value={interestType}
                    onChange={(e) => setInterestType(e.target.value)}
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] focus:border-[#0071E3] focus:outline-none"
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
                  <label htmlFor="ark-sector-focus" className="block text-xs font-semibold text-[#1D1D1F] mb-1.5">
                    Primary Sector Focus
                  </label>
                  <select
                    id="ark-sector-focus"
                    value={sectorFocus}
                    onChange={(e) => setSectorFocus(e.target.value)}
                    className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] focus:border-[#0071E3] focus:outline-none"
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
                <label htmlFor="ark-contact-notes" className="block text-xs font-semibold text-[#1D1D1F] mb-1.5">
                  Connected Devices or Goals (Optional)
                </label>
                <textarea
                  id="ark-contact-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share which Matter devices, home systems, or service sectors you want ARK to connect..."
                  className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:outline-none"
                />
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 text-xs text-red-600">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-[#6E6E73]">
                  Used strictly to schedule your ARK onboarding brief.
                </span>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-3 text-xs font-semibold text-white bg-[#0071E3] hover:bg-[#0077ED] rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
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
