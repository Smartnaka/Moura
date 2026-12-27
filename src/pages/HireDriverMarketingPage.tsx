import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  MapPin,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Button, Card, SafeImage } from '../components/ui';
import { buildLoginUrl, buildRegisterUrl } from '../lib/routes';

const HERO_IMAGE = '/src/assets/images/hero_lagos_chauffeur_1795309126635.jpg';
const IMG_TUNDE = '/src/assets/images/driver_tunde_balogun_1795309128396.jpg';
const IMG_AMAKA = '/src/assets/images/driver_amaka_nwosu_1795309128080.jpg';
const IMG_CHINEDU = '/src/assets/images/driver_chinedu_okafor_1795309128141.jpg';

const BENEFITS = [
  {
    icon: ShieldCheck,
    title: 'Identity & Document Vetting',
    description:
      'Every listed driver goes through administrative review covering driver’s license details, LASDRI credentials, and identity verification before appearing on the marketplace.',
  },
  {
    icon: CalendarClock,
    title: 'Flexible Engagement Durations',
    description:
      'Hire by the hour for errands and meetings, daily for full schedules, weekly for project visits, or monthly for dedicated household and corporate driving.',
  },
  {
    icon: MapPin,
    title: 'Built Around Lagos Corridors',
    description:
      'Filter verified professionals by coverage area across Victoria Island, Ikoyi, Lekki Phase 1, and Ikeja GRA, as well as experience and driving specialization.',
  },
  {
    icon: CreditCard,
    title: 'Paystack-Protected Checkout',
    description:
      'Pricing is calculated on the server in Nigerian Naira before you commit, with verified Paystack payment receipts and full trip status tracking in your dashboard.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Sign in or create your account',
    description:
      'Access the full driver marketplace using your email or Google account so your bookings, receipts, and messages stay attached to your dashboard.',
  },
  {
    step: '02',
    title: 'Browse and filter verified drivers',
    description:
      'Compare Lagos coverage areas, years of experience, driving categories, availability, and transparent hourly to monthly Naira rates.',
  },
  {
    step: '03',
    title: 'Confirm dates and complete checkout',
    description:
      'Submit your pickup schedule with server-side conflict checks and lock in your engagement using secure Paystack checkout.',
  },
  {
    step: '04',
    title: 'Manage every trip in one place',
    description:
      'Track driver acceptance, trip progress, digital receipts, and support directly from your ProDriversNG customer workspace.',
  },
];

const SERVICE_CATEGORIES = [
  {
    title: 'Executive Chauffeur',
    description:
      'Discreet, punctual drivers experienced with boardroom schedules, Victoria Island and Ikoyi offices, and client hospitality.',
    image: IMG_TUNDE,
    alt: 'Executive chauffeur portrait in Lagos',
  },
  {
    title: 'Airport & Protocol Pickups',
    description:
      'Timed arrivals and departures around Murtala Muhammed Airport with structured flight notes and gate instructions.',
    image: IMG_AMAKA,
    alt: 'Professional female driver ready for airport protocol service',
  },
  {
    title: 'Corporate & Intercity Travel',
    description:
      'Dependable long-distance and multi-day driving support for business teams, events, and scheduled regional travel.',
    image: IMG_CHINEDU,
    alt: 'Verified Nigerian driver experienced in corporate and intercity travel',
  },
];

export function HireDriverMarketingPage() {
  const location = useLocation();
  const redirectTarget = `/drivers${location.search}`;
  const loginUrl = buildLoginUrl({ redirect: redirectTarget });
  const registerUrl = buildRegisterUrl({ redirect: redirectTarget });

  return (
    <div className="bg-[var(--pd-bg)] text-[var(--pd-ink)]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[var(--pd-ink)] text-white">
        <img
          src={HERO_IMAGE}
          alt="Professional Nigerian chauffeur preparing a vehicle in Lagos"
          loading="eager"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#121714]/95 via-[#121714]/82 to-[#121714]/45" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-emerald-300">
              ProDriversNG · Chauffeur Placement
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.08] [text-wrap:balance]">
              Hire a verified professional driver for your own vehicle.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
              Sign in to browse vetted Lagos drivers by location, experience, category, and transparent Naira rates—available hourly, daily, weekly, or monthly.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to={loginUrl}>
                <Button
                  variant="primary"
                  size="lg"
                  className="border border-white/20"
                >
                  <UserCheck className="h-4 w-4" />
                  <span>Hire a Driver</span>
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
              You’ll be redirected right back to the Hire a Driver directory after signing in.
            </p>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pd-primary)]">
            Why ProDriversNG
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--pd-ink)]">
            Built for peace of mind behind the wheel
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--pd-ink-muted)] sm:text-base">
            Replace informal referrals and unpredictable cash negotiations with documented vetting, structured scheduling, and clear Naira pricing.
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

      {/* Specializations */}
      <section className="border-y border-[var(--pd-border)] bg-[var(--pd-surface)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pd-primary)]">
                Driver Categories
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--pd-ink)]">
                Find the right specialist for every schedule
              </h2>
            </div>
            <Link
              to={loginUrl}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--pd-primary)] hover:underline"
            >
              <span>Sign in to view available drivers</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {SERVICE_CATEGORIES.map((cat) => (
              <Card key={cat.title} className="overflow-hidden">
                <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--pd-surface-muted)]">
                  <SafeImage
                    src={cat.image}
                    alt={cat.alt}
                    fallbackType="driver"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="p-6">
                  <h3 className="font-display text-lg font-semibold text-[var(--pd-ink)]">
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
            From sign-in to confirmed chauffeur in four steps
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

      {/* Verification Standards + Bottom CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <Card className="overflow-hidden border-[var(--pd-border)] bg-[var(--pd-surface)] p-8 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pd-primary)]">
                Ready to Get Started?
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--pd-ink)] sm:text-3xl">
                Access the full Hire a Driver marketplace
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--pd-ink-muted)] sm:text-base">
                Browse verified chauffeurs, compare rates, review credentials, and book securely from your customer account.
              </p>
              <ul className="mt-5 grid grid-cols-1 gap-2.5 text-sm text-[var(--pd-ink)] sm:grid-cols-2">
                {[
                  'Admin-reviewed license & ID records',
                  'Server-verified availability windows',
                  'Transparent hourly to monthly pricing',
                  'Tracked dispatch & Paystack receipts',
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
                  <UserCheck className="h-4 w-4" />
                  <span>Hire a Driver</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/register?role=DRIVER" className="w-full sm:w-auto">
                <Button variant="outline" size="md" className="w-full sm:w-auto">
                  Want to drive? Become a Partner
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
