import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildLoginUrl,
  buildRegisterUrl,
  canRoleAccessPath,
  getPostAuthRoute,
} from '../src/lib/routes.ts';

function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf8');
}

test('buildRegisterUrl builds safe signup redirects and rejects open redirects', () => {
  assert.equal(buildRegisterUrl(), '/register');
  assert.equal(
    buildRegisterUrl({ redirect: '/drivers' }),
    '/register?redirect=%2Fdrivers',
  );
  assert.equal(
    buildRegisterUrl({ redirect: '/book?driverId=7&pickup=Lekki' }),
    '/register?redirect=%2Fbook%3FdriverId%3D7%26pickup%3DLekki',
  );
  assert.equal(
    buildRegisterUrl({ redirect: '/onboarding?redirect=%2Fbook%3FcarId%3D2' }),
    '/register?redirect=%2Fbook%3FcarId%3D2',
  );
  assert.equal(buildRegisterUrl({ redirect: '//evil.com' }), '/register');
  assert.equal(
    buildRegisterUrl({ role: 'DRIVER', redirect: '/dashboard/driver' }),
    '/register?role=DRIVER&redirect=%2Fdashboard%2Fdriver',
  );
});

test('Post-auth redirects return customers to Hire a Driver and Book a Ride without loops', () => {
  assert.equal(
    getPostAuthRoute({ role: 'CUSTOMER', onboardingCompleted: true }, '/drivers'),
    '/drivers',
  );
  assert.equal(
    getPostAuthRoute({ role: 'CUSTOMER', onboardingCompleted: true }, '/drivers/app'),
    '/drivers/app',
  );
  assert.equal(
    getPostAuthRoute(
      { role: 'CUSTOMER', onboardingCompleted: true },
      '/book?driverId=4&pickup=Ikoyi',
    ),
    '/book?driverId=4&pickup=Ikoyi',
  );
  assert.equal(
    getPostAuthRoute({ role: 'CUSTOMER', onboardingCompleted: true }, '/book/app'),
    '/book/app',
  );

  // Incomplete onboarding routes through /onboarding and preserves target
  assert.equal(
    getPostAuthRoute({ role: 'CUSTOMER', onboardingCompleted: false }, '/drivers'),
    '/onboarding?redirect=%2Fdrivers',
  );
  assert.equal(
    getPostAuthRoute({ role: 'CUSTOMER', onboardingCompleted: false }, '/book?serviceType=DRIVER_HIRE'),
    '/onboarding?redirect=%2Fbook%3FserviceType%3DDRIVER_HIRE',
  );

  // All authenticated roles can access /drivers, /drivers/app, /book, /book/app
  for (const role of ['CUSTOMER', 'DRIVER', 'VEHICLE_OWNER', 'ADMIN'] as const) {
    assert.equal(canRoleAccessPath(role, '/drivers'), true);
    assert.equal(canRoleAccessPath(role, '/drivers/app'), true);
    assert.equal(canRoleAccessPath(role, '/book'), true);
    assert.equal(canRoleAccessPath(role, '/book/app'), true);
  }

  assert.equal(
    buildLoginUrl({ redirect: '/drivers' }),
    '/login?redirect=%2Fdrivers',
  );
  assert.equal(
    buildLoginUrl({ redirect: '/book' }),
    '/login?redirect=%2Fbook',
  );
});

test('App.tsx separates public marketing pages from authenticated Hire a Driver and Book a Ride apps', () => {
  const appSrc = readRepoFile('src/App.tsx');
  assert.match(appSrc, /const authenticatedDriversView = \([\s\S]*?<ServiceWorkspaceFrame[\s\S]*?<DriversPage \/>[\s\S]*?<\/ServiceWorkspaceFrame>/);
  assert.match(appSrc, /const authenticatedBookingView = \([\s\S]*?<ServiceWorkspaceFrame[\s\S]*?<BookingPage \/>[\s\S]*?<\/ServiceWorkspaceFrame>/);
  assert.match(appSrc, /path="\/drivers"[\s\S]*?<AuthExperienceRoute[\s\S]*?publicElement=\{<HireDriverMarketingPage \/>\}[\s\S]*?authenticatedElement=\{authenticatedDriversView\}/);
  assert.match(appSrc, /path="\/drivers\/app"[\s\S]*?<RequireAuthRoute>[\s\S]*?authenticatedDriversView/);
  assert.match(appSrc, /path="\/book"[\s\S]*?<AuthExperienceRoute[\s\S]*?publicElement=\{<BookRideMarketingPage \/>\}[\s\S]*?authenticatedElement=\{authenticatedBookingView\}/);
  assert.match(appSrc, /path="\/book\/app"[\s\S]*?<RequireAuthRoute>[\s\S]*?authenticatedBookingView/);
  assert.match(appSrc, /isServiceAppPath\(pathname\)/);
  assert.match(appSrc, /isServiceEntryPath\(pathname\)/);
  // Dynamic driver profile route stays intact
  assert.match(appSrc, /path="\/drivers\/:id" element=\{<DriverProfilePage \/>\}/);
});

test('Public marketing pages keep clear CTAs, safe auth redirects, and zero duplicated booking logic', () => {
  const hireMarketing = readRepoFile('src/pages/HireDriverMarketingPage.tsx');
  assert.match(hireMarketing, /buildLoginUrl\(\{ redirect: redirectTarget \}\)/);
  assert.match(hireMarketing, /buildRegisterUrl\(\{ redirect: redirectTarget \}\)/);
  assert.match(hireMarketing, /Hire a Driver/);
  assert.doesNotMatch(hireMarketing, /\/api\/bookings/);
  assert.doesNotMatch(hireMarketing, /\/api\/drivers/);
  assert.doesNotMatch(hireMarketing, /slate-|#111315|#F5F6F8|#32BB78/);

  const bookMarketing = readRepoFile('src/pages/BookRideMarketingPage.tsx');
  assert.match(bookMarketing, /buildLoginUrl\(\{ redirect: redirectTarget \}\)/);
  assert.match(bookMarketing, /buildRegisterUrl\(\{ redirect: redirectTarget \}\)/);
  assert.match(bookMarketing, /Book a Ride/);
  assert.doesNotMatch(bookMarketing, /\/api\/bookings/);
  assert.doesNotMatch(bookMarketing, /\/api\/pricing\/quote/);
  assert.doesNotMatch(bookMarketing, /\/api\/payments/);
  assert.doesNotMatch(bookMarketing, /slate-|#111315|#F5F6F8|#32BB78/);

  // Original functional pages remain intact
  const driversApp = readRepoFile('src/pages/DriversPage.tsx');
  assert.match(driversApp, /\/api\/drivers\?/);
  assert.match(driversApp, /<DriverCard/);

  const bookingApp = readRepoFile('src/pages/BookingPage.tsx');
  assert.match(bookingApp, /\/api\/pricing\/quote/);
  assert.match(bookingApp, /\/api\/bookings/);
  assert.match(bookingApp, /\/api\/payments\/initialize/);
});

test('AuthExperienceRoute waits for auth resolution and renders public vs authenticated experience cleanly', () => {
  const guardsSrc = readRepoFile('src/components/routing/RouteGuards.tsx');
  assert.match(guardsSrc, /export function AuthExperienceRoute\(/);
  assert.match(guardsSrc, /if \(loading \|\| isSigningOut \|\| authStatus === 'loading'\)/);
  assert.match(guardsSrc, /return <>\{user \? authenticatedElement : publicElement\}<\/>;/);
});
