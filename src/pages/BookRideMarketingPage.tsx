import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Car,
  CheckCircle2,
  CreditCard,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { Button, Card, SafeImage } from '../components/ui';
import { buildLoginUrl, buildRegisterUrl } from '../lib/routes';

const IMG_SUV = '/src/assets/images/vehicle_luxury_suv_1795309127017.jpg';
const IMG_SEDAN = '/src/assets/images/vehicle_exec_sedan_1795309126661.jpg';
const IMG_VAN = '/src/assets/images/vehicle_executive_van_1795309127419.jpg';
const IMG_ECONOMY = '/src/assets/images/vehicle_economy_compact_1795309127763.jpg';

const RIDE_OPTIONS = [
  {
    title: 'Car + Chauffeur',
    description:
      'Pair an approved vehicle with a vetted driver for executive meetings, full-day errands, and effortless city travel.',
    image: IMG_SUV,
    alt: 'Executive SUV available for chauffeur-driven booking',
  },
  {
    title: 'Self-Drive Car Rental',
    description:
      'Reserve inspected sedans, SUVs, and compact vehicles by the day, week, or month with clear pickup terms.',
    image: IMG_ECONOMY,
    alt: 'Compact vehicle available for self-drive rental',
  },
  {
    title: 'Airport Transfers',
    description:
      'Schedule timed pickups and drop-offs to and from Murtala Muhammed Airport with flight number and protocol notes.',
    image: IMG_SEDAN,
    alt: 'Executive sedan prepared for airport transfer',
  },
  {
    title: 'Corporate, Intercity & Events',
    description:
      'Coordinate multi-day itineraries, group vans, guest shuttles, and intercity trips with upfront Naira quotes.',
    image: IMG_VAN,
    alt: 'Executive van for corporate and group transportation',
  },
];

const BENEFITS = [
  {
    icon: ShieldCheck,
    title: 'Server-Verified Availability',
    description:
      'Every reservation checks live driver and vehicle schedules on the server before confirmation to prevent double bookings.',
  },
  {
    icon: CreditCard,
    title: 'Transparent Naira Pricing',
    description:
      'Review a complete itemized breakdown—driver fee, vehicle rate, and service fee—before you proceed to Paystack checkout.',
  },
  {
    icon: MapPin,
    title: 'Pickup & Destination Clarity',
    description:
      'Enter Lagos pickup areas, optional destinations, flight codes, and gate instructions directly inside the booking workflow.',
  },
  {
    icon: CalendarCheck,
    title: 'Tracked From One Workspace',
    description:
      'Follow payment verification, driver and fleet approvals, status updates, and digital receipts inside your customer dashboard.',
  },
];

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Sign in to unlock booking',
    description:
      'Authenticate with your email or Google account so every reservation and receipt is securely linked to your profile.',
  },
  {
    step: '02',
    title: 'Pick service & Lagos route',
    description:
      'Choose driver-only, self-drive, chauffeur-driven car, airport transfer, corporate, intercity, or event travel.',
  },
  {
    step: '03',
    title: 'Select driver, vehicle & dates',
    description:
      'Choose available professionals and approved fleet vehicles, then review your live server-calculated Naira breakdown.',
  },
  {
    step: '04',
    title: 'Confirm & pay with Paystack',
    description:
      'Lock in dispatch immediately via Paystack checkout and track every milestone in your ProDriversNG dashboard.',
  },
];

export function BookRideMarketingPage() {
  const location = useLocation();
  const hasTripParams = location.search.length > 1;
  const redirectTarget = `/book${location.search}`;
  const loginUrl = buildLoginUrl({ redirect: redirectTarget });
  const registerUrl = buildRegisterUrl({ redirect: redirectTarget });

  return (
    <div className="bg-[var(--pd-bg)] text-[var(--pd-ink)]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[var(--pd-ink)] text-white">
        <img
          src={IMG_SUV}
          alt="Executive SUV ready for booking in Lagos"
          loading="eager"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#121714]/95 via-[#121714]/82 to-[#121714]/45" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-emerald-300">
              ProDriversNG · Ride & Fleet Booking
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.08] [text-wrap:balance]">
              Book a driver, a rental car, or a complete chauffeur-driven ride.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
              One straightforward booking flow for Lagos airport transfers, business travel, daily errands, self-drive rentals, and intercity trips—with upfront Naira pricing.
            </p>

            {hasTripParams ? (
              <div className="mt-5 rounded-lg border border-emerald-400/35 bg-emerald-950/60 px-4 py-3 text-xs leading-relaxed text-emerald-100">
                Your trip selections are saved in the link. Sign in or create an account to continue straight to live pricing and booking confirmation.
              </div>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to={loginUrl}>
                <Button
                  variant="primary"
                  size="lg"
                  className="border border-white/20"
                >
                  <Car className="h-4 w-4" />
                  <span>Book a Ride</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to={registerUrl}>
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/35 bg-white/10 text-white hover:bg-white hover:text-[var(--pd-ink)]"
                >
                  Create an Account
                </Button>
              </Link>
            </div>

            <p className="mt-4 text-xs text-white/65">
              You’ll be taken directly to the Book a Ride workspace once signed in.
            </p>
          </div>
        </div>
      </section>

      {/* Available Options */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pd-primary)]">
              Available Services
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--pd-ink)]">
              Every ride option in one booking experience
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--pd-ink-muted)] sm:text-base">
              Pick only a professional driver, rent a self-drive vehicle, or combine both with tailored itinerary notes.
            </p>
          </div>
          <Link
            to="/cars"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--pd-primary)] hover:underline"
          >
            <span>Explore available vehicles</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {RIDE_OPTIONS.map((opt) => (
            <Card key={opt.title} className="overflow-hidden">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--pd-surface-muted)]">
                <SafeImage
                  src={opt.image}
                  alt={opt.alt}
                  fallbackType="car"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-5">
                <h3 className="font-display text-base font-semibold text-[var(--pd-ink)]">
                  {opt.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--pd-ink-muted)]">
                  {opt.description}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Benefits */}
      <section className="border-y border-[var(--pd-border)] bg-[var(--pd-surface)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pd-primary)]">
              Built for Reliability
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--pd-ink)]">
              Clear pricing and dependable dispatch before you pay
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-[var(--pd-border)] bg-[var(--pd-bg)] p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--pd-primary-soft)] text-[var(--pd-primary)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-[var(--pd-ink)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--pd-ink-muted)]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Booking Process */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pd-primary)]">
            Booking Process
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--pd-ink)]">
            How booking a ride works
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {PROCESS_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-[var(--pd-border)] bg-[var(--pd-surface)] p-6"
            >
              <span className="font-mono text-sm font-bold text-[var(--pd-primary)]">
                {item.step}
              </span>
              <h3 className="mt-3 font-display text-base font-semibold text-[var(--pd-ink)]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--pd-ink-muted)]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <Card className="border-[var(--pd-border)] bg-[var(--pd-surface)] p-8 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pd-primary)]">
                Plan Your Next Trip
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--pd-ink)] sm:text-3xl">
                Ready to reserve your ride?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--pd-ink-muted)] sm:text-base">
                Sign in to access live route preview, driver and vehicle selection, instant server-calculated quotes, and Paystack checkout.
              </p>
              <ul className="mt-5 grid grid-cols-1 gap-2.5 text-sm text-[var(--pd-ink)] sm:grid-cols-2">
                {[
                  '7 booking modes in one form',
                  'Live server-calculated Naira quotes',
                  'Route preview & flight note support',
                  'Instant booking tracking & receipts',
                ].map((point) => (
                  <li key={point} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--pd-primary)]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-5 lg:items-end">
              <Link to={loginUrl} className="w-full sm:w-auto">
                <Button variant="primary" size="lg" className="w-full sm:w-auto">
                  <Car className="h-4 w-4" />
                  <span>Book a Ride</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/cars" className="w-full sm:w-auto">
                <Button variant="outline" size="md" className="w-full sm:w-auto">
                  Browse Vehicles First
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
