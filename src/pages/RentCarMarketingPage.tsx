import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Car,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { Button, Card, SafeImage } from '../components/ui';
import { buildLoginUrl, buildRegisterUrl } from '../lib/routes';

const HERO_IMAGE = '/src/assets/images/vehicle_luxury_suv_1795309127017.jpg';
const IMG_SUV = '/src/assets/images/vehicle_luxury_suv_1795309127017.jpg';
const IMG_SEDAN = '/src/assets/images/vehicle_exec_sedan_1795309126661.jpg';
const IMG_VAN = '/src/assets/images/vehicle_executive_van_1795309127419.jpg';
const IMG_ECONOMY = '/src/assets/images/vehicle_economy_compact_1795309127763.jpg';

const BENEFITS = [
  {
    icon: ShieldCheck,
    title: 'Admin-Inspected Fleet',
    description:
      'Every listed vehicle undergoes approval covering plate details, category, seating capacity, and safety status before going live in the marketplace.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Self-Drive or Chauffeur-Driven',
    description:
      'Filter by vehicles that allow self-drive rentals or pair your preferred SUV, sedan, or executive van with a vetted ProDriversNG chauffeur.',
  },
  {
    icon: CalendarClock,
    title: 'Daily to Monthly Flexibility',
    description:
      'Reserve cars for a single Lagos workday, multi-day corporate visits, weekend travel, or full monthly mobility with live conflict protection.',
  },
  {
    icon: CreditCard,
    title: 'Paystack-Protected Checkout',
    description:
      'Transparent Naira daily, weekly, and monthly rates are verified on the server, complete with Paystack receipts you can view and print anytime.',
  },
];

const FLEET_CATEGORIES = [
  {
    title: 'Luxury & Executive SUVs',
    description:
      'Spacious, road-ready SUVs suited for Victoria Island meetings, family travel, diplomatic hospitality, and intercity highways.',
    image: IMG_SUV,
    alt: 'Executive SUV available for rental in Lagos',
  },
  {
    title: 'Executive Sedans',
    description:
      'Clean, comfortable sedans tailored for corporate commutes, airport transfers, and punctual city schedules across Ikoyi and Ikeja GRA.',
    image: IMG_SEDAN,
    alt: 'Executive sedan prepared for corporate rental in Lagos',
  },
  {
    title: 'Vans & Group Buses',
    description:
      '7+ and 14+ seat vans and buses for team offsites, wedding shuttles, conferences, and coordinated airport arrivals.',
    image: IMG_VAN,
    alt: 'Executive passenger van for group transport in Lagos',
  },
  {
    title: 'Economy Compacts',
    description:
      'Fuel-efficient everyday vehicles for practical city errands, solo business trips, and budget-friendly self-drive rentals.',
    image: IMG_ECONOMY,
    alt: 'Compact economy car available for Lagos rentals',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Sign in or create your account',
    description:
      'Use your email or Google account to unlock the live Car Rental Marketplace and keep every rental and receipt in one workspace.',
  },
  {
    step: '02',
    title: 'Filter by category, seats, and budget',
    description:
      'Compare Lagos locations, transmission, seating capacity, rental mode, and daily Naira budget to find the exact vehicle you need.',
  },
  {
    step: '03',
    title: 'Reserve dates and pay securely',
    description:
      'Select self-drive or chauffeur-driven service with server-verified availability checks and confirm via Paystack checkout.',
  },
  {
    step: '04',
    title: 'Track approvals and print receipts',
    description:
      'Follow fleet owner approval, pickup schedules, status updates, and official printable Naira receipts right in your dashboard.',
  },
];

export function RentCarMarketingPage() {
  const location = useLocation();
  const redirectTarget = `/cars${location.search}`;
  const loginUrl = buildLoginUrl({ redirect: redirectTarget });
  const registerUrl = buildRegisterUrl({ redirect: redirectTarget });

  return (
    <div className="bg-[var(--pd-bg)] text-[var(--pd-ink)]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[var(--pd-ink)] text-white">
        <img
          src={HERO_IMAGE}
          alt="Inspected luxury SUV available for rent in Lagos"
          loading="eager"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#121714]/95 via-[#121714]/82 to-[#121714]/45" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-emerald-300">
              ProDriversNG · Fleet Rental Marketplace
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.08] [text-wrap:balance]">
              Rent inspected vehicles across Lagos, on your terms.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
              Sign in to browse verified SUVs, executive sedans, vans, buses, and economy compacts—choose self-drive or chauffeur-driven service with upfront Naira rates.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to={loginUrl}>
                <Button
                  variant="primary"
                  size="lg"
                  className="border border-white/20"
                >
                  <Car className="h-4 w-4" />
                  <span>Rent a Car</span>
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
              You’ll be redirected straight to the Car Rental Marketplace after signing in.
            </p>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pd-primary)]">
            Why Rent With ProDriversNG
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--pd-ink)]">
            Dependable vehicles without the guesswork
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--pd-ink-muted)] sm:text-base">
            Every vehicle on our platform is reviewed by operations before booking, backed by structured scheduling, clear rental rules, and verified payment records.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--pd-primary-soft)] text-[var(--pd-primary)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-[var(--pd-ink)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--pd-ink-muted)]">
                  {item.description}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Fleet Categories */}
      <section className="border-y border-[var(--pd-border)] bg-[var(--pd-surface)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pd-primary)]">
                Fleet Categories
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--pd-ink)]">
                Choose the right vehicle for every trip
              </h2>
            </div>
            <Link
              to={loginUrl}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--pd-primary)] hover:underline"
            >
              <span>Sign in to browse live fleet</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FLEET_CATEGORIES.map((cat) => (
              <Card key={cat.title} className="overflow-hidden">
                <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--pd-surface-muted)]">
                  <SafeImage
                    src={cat.image}
                    alt={cat.alt}
                    fallbackType="car"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <h3 className="font-display text-base font-semibold text-[var(--pd-ink)]">
                    {cat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--pd-ink-muted)]">
                    {cat.description}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pd-primary)]">
            How It Works
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--pd-ink)]">
            From sign-in to confirmed pickup in four steps
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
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
        <Card className="overflow-hidden border-[var(--pd-border)] bg-[var(--pd-surface)] p-8 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pd-primary)]">
                Ready to Reserve?
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--pd-ink)] sm:text-3xl">
                Unlock the full Car Rental Marketplace
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--pd-ink-muted)] sm:text-base">
                Filter real-time Lagos fleet availability by seats, transmission, rental mode, and budget—all inside your ProDriversNG account.
              </p>
              <ul className="mt-5 grid grid-cols-1 gap-2.5 text-sm text-[var(--pd-ink)] sm:grid-cols-2">
                {[
                  'Admin-approved vehicles across Lagos',
                  'Self-drive and chauffeur-driven options',
                  'Transparent daily to monthly Naira rates',
                  'Printable Paystack payment receipts',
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
                  <span>Rent a Car</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/register?role=VEHICLE_OWNER" className="w-full sm:w-auto">
                <Button variant="outline" size="md" className="w-full sm:w-auto">
                  Own vehicles? List Your Fleet
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
