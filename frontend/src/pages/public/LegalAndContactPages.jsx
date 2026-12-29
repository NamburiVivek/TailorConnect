import { useState } from 'react';
import { Check, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { BRAND } from '../../constants/tailoring';
import { useAuth } from '../../context/AuthContext';
import { submitEnquiryApi } from '../../services/catalogService';

export function ContactPage() {
  const { isFirebaseMode } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (isFirebaseMode) {
      setSubmitting(true);
      try {
        await submitEnquiryApi(form);
      } catch (err) {
        setErrorMsg(err.message || 'Could not send enquiry.');
        setSubmitting(false);
        return;
      } finally {
        setSubmitting(false);
      }
    }
    setSubmitted(true);
    setForm({ name: '', email: '', phone: '', message: '' });
  };

  return (
    <div>
      <section className="bg-navy py-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Eyebrow light>Visit or Write</Eyebrow>
          <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">Contact Studio</h1>
          <p className="mt-2 max-w-xl text-sm text-white/75">
            Reach out for custom orders, bridal trousseaus, measurement enquiries, or alteration support.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
        <Card className="space-y-4 lg:col-span-5">
          <h2 className="font-serif text-2xl font-semibold text-navy">SHAPE Atelier</h2>
          <div className="space-y-3 text-xs text-navy/80">
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-bronze" />
              <span>{BRAND.address}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-bronze" />
              <span>{BRAND.phone}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-bronze" />
              <span>{BRAND.supportEmail}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-bronze" />
              <span>Mon – Sat • 10:30 AM – 8:00 PM</span>
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <h2 className="font-serif text-2xl font-semibold text-navy">Send an Enquiry</h2>
          {submitted ? (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#9FD0B0] bg-status-completed p-4 text-xs font-semibold text-status-completed-text">
              <Check className="h-4 w-4" /> Thank you! Our master tailor desk will reply shortly.
            </div>
          ) : null}
          {errorMsg ? (
            <div className="mt-4 rounded-xl border border-[#E6B3B3] bg-status-cancelled p-3 text-xs font-semibold text-status-cancelled-text">
              {errorMsg}
            </div>
          ) : null}
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Your Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <Input
                label="Email Address"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <Input
              label="Phone (Optional)"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-navy/80">Message</span>
              <textarea
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell us about the outfit, fabric, or fitting date..."
                className="w-full rounded-xl border border-sand bg-cream-light/60 p-3 text-xs text-navy focus:border-gold focus:bg-white focus:outline-none"
              />
            </label>
            <Button type="submit" variant="primary" size="sm">
              <Send className="h-3.5 w-3.5" /> Send Message
            </Button>
          </form>
        </Card>
      </section>
    </div>
  );
}

export function LegalPage({ type }) {
  const isPrivacy = type === 'privacy';
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <div>
        <Eyebrow>Studio Policies</Eyebrow>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-navy">
          {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
        </h1>
      </div>

      <Card className="space-y-4 text-sm leading-relaxed text-navy/80">
        {isPrivacy ? (
          <>
            <p>
              <strong>SHAPE ({BRAND.tagline})</strong> collects your name, contact details, delivery
              addresses, and body measurement profiles solely to craft, fit, and deliver your
              custom garments.
            </p>
            <p>
              Payment cards and CVVs are never stored on SHAPE servers; online payments are
              processed via Razorpay tokenisation with masked reference details only.
            </p>
            <p>
              You may export your measurement history or submit an account deletion request at any
              time from Profile Settings.
            </p>
          </>
        ) : (
          <>
            <p>
              <strong>Bespoke Orders &amp; Quotations:</strong> Custom garments begin production
              once your quotation or final pricing and advance payment are confirmed.
            </p>
            <p>
              <strong>Trial Fittings &amp; Alterations:</strong> Complimentary trial-fitting
              adjustments are included on every new custom outfit prior to final delivery.
            </p>
            <p>
              <strong>Appointments:</strong> Please reschedule or cancel studio appointments at
              least 12 hours in advance.
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
