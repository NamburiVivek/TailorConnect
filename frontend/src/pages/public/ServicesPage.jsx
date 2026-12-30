import { useMemo, useState } from 'react';
import { ArrowRight, Calendar, Check, Clock, MapPin, Phone, Scissors } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Card, Eyebrow } from '../../components/ui';
import { BRAND } from '../../constants/tailoring';
import { useAuth } from '../../context/AuthContext';
import { getServices } from '../../services/catalogService';

export function ServicesPage() {
  const services = useMemo(() => getServices(), []);
  const { isAuthenticated, role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const inPortal = location.pathname.startsWith('/account');
  const [selectedServiceId, setSelectedServiceId] = useState(services[0].id);

  const selectedService =
    services.find((s) => s.id === selectedServiceId) || services[0];

  const bookingTarget =
    isAuthenticated && role === 'customer' ? '/account/appointments/book' : '/register';

  return (
    <div className={inPortal ? 'space-y-6' : ''}>
      {/* Header */}
      {inPortal ? (
        <div>
          <Eyebrow>Customer Portal</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Tailoring Services
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            From bespoke custom garments and wedding trousseaus to precision alterations and in-studio fitting sessions.
          </p>
        </div>
      ) : (
        <section className="bg-navy py-12 text-white sm:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Eyebrow light>Studio Craftsmanship</Eyebrow>
            <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">
              Tailoring Services
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-white/75">
              From bespoke custom garments and wedding trousseaus to precision alterations and
              in-studio fitting sessions.
            </p>
          </div>
        </section>
      )}

      <section className={inPortal ? 'space-y-8' : 'mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8'}>
        {/* Service Cards */}
        <div className="grid gap-6 md:grid-cols-2">
          {services.map((service) => {
            const active = selectedServiceId === service.id;
            return (
              <Card
                key={service.id}
                onClick={() => setSelectedServiceId(service.id)}
                className={`cursor-pointer transition ${
                  active
                    ? 'border-gold ring-2 ring-gold/30'
                    : 'hover:-translate-y-0.5 hover:border-bronze'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze">
                      <Clock className="h-3.5 w-3.5" />
                      {service.duration}
                    </span>
                    <h2 className="mt-1.5 font-serif text-2xl font-semibold text-navy">
                      {service.title}
                    </h2>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-gold-light">
                    <Scissors className="h-5 w-5" />
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-navy/75">{service.summary}</p>

                <ul className="mt-4 space-y-2 border-t border-sand/60 pt-4">
                  {service.includes.map((point) => (
                    <li key={point} className="flex items-center gap-2 text-xs text-navy/85">
                      <Check className="h-3.5 w-3.5 shrink-0 text-bronze" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex items-center justify-between border-t border-sand/60 pt-4">
                  <span className="text-xs font-semibold text-navy">{service.startingPrice}</span>
                  <Button
                    variant={active ? 'primary' : 'outline'}
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(bookingTarget);
                    }}
                  >
                    Book {service.title} <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Studio Location & Selected Service Callout */}
        <Card className="bg-navy text-white">
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-7">
              <Eyebrow light>Ready to Visit SHAPE?</Eyebrow>
              <h3 className="font-serif text-3xl font-semibold">
                Selected: <span className="text-gold-light">{selectedService.title}</span>
              </h3>
              <p className="text-sm text-white/75">
                Walk-in and scheduled consultations are hosted at our studio Monday through
                Saturday, 10:30 AM – 8:00 PM.
              </p>
              <div className="flex flex-wrap gap-5 pt-2 text-xs text-white/80">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-gold-light" /> {BRAND.address}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-gold-light" /> {BRAND.phone}
                </span>
              </div>
            </div>

            <div className="flex justify-start lg:col-span-5 lg:justify-end">
              <Button variant="gold" size="lg" onClick={() => navigate(bookingTarget)}>
                <Calendar className="h-4 w-4" />
                Schedule Appointment
              </Button>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
