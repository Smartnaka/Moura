import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { buildCsvContent, escapeCsvCell } from '../src/lib/export.ts';
import {
  buildLoginUrl,
  buildRegisterUrl,
  canRoleAccessPath,
  getPostAuthRoute,
} from '../src/lib/routes.ts';

function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf8');
}

test('CSV helpers escape quotes, commas, newlines, and neutralize formula injection', () => {
  assert.equal(escapeCsvCell(null), '');
  assert.equal(escapeCsvCell(undefined), '');
  assert.equal(escapeCsvCell('Victoria Island, Lagos'), '"Victoria Island, Lagos"');
  assert.equal(escapeCsvCell('He said "OK"'), '"He said ""OK"""');
  assert.equal(escapeCsvCell('Line 1\nLine 2'), '"Line 1\nLine 2"');
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('+cmd|calc'), "'+cmd|calc");
  assert.equal(escapeCsvCell('@alert(1)'), "'@alert(1)");
  assert.equal(escapeCsvCell(-25000), '-25000');
  assert.equal(escapeCsvCell('-12500.50'), '-12500.50');

  const csv = buildCsvContent(
    ['Reference', 'Amount', 'Note'],
    [
      ['PSK-001', 150000, 'Lekki, Phase 1'],
      ['PSK-002', -5000, '=malicious'],
    ],
  );
  assert.equal(
    csv,
    'Reference,Amount,Note\r\nPSK-001,150000,"Lekki, Phase 1"\r\nPSK-002,-5000,\'=malicious',
  );
});

test('App.tsx separates public Rent a Car marketing page from authenticated CarsPage', () => {
  const appSrc = readRepoFile('src/App.tsx');
  assert.match(
    appSrc,
    /const authenticatedCarsView = \([\s\S]*?<ServiceWorkspaceFrame[\s\S]*?<CarsPage \/>[\s\S]*?<\/ServiceWorkspaceFrame>/,
  );
  assert.match(
    appSrc,
    /path="\/cars"[\s\S]*?<AuthExperienceRoute[\s\S]*?publicElement=\{<RentCarMarketingPage \/>\}[\s\S]*?authenticatedElement=\{authenticatedCarsView\}/,
  );
  assert.match(
    appSrc,
    /path="\/cars\/app"[\s\S]*?<RequireAuthRoute>[\s\S]*?authenticatedCarsView/,
  );
  assert.match(appSrc, /path="\/cars\/:id" element=\{<CarDetailsPage \/>\}/);

  for (const role of ['CUSTOMER', 'DRIVER', 'VEHICLE_OWNER', 'ADMIN'] as const) {
    assert.equal(canRoleAccessPath(role, '/cars'), true);
    assert.equal(canRoleAccessPath(role, '/cars/app'), true);
  }

  assert.equal(
    getPostAuthRoute({ role: 'CUSTOMER', onboardingCompleted: true }, '/cars'),
    '/cars',
  );
  assert.equal(
    getPostAuthRoute({ role: 'CUSTOMER', onboardingCompleted: true }, '/cars/app'),
    '/cars/app',
  );
  assert.equal(
    getPostAuthRoute({ role: 'CUSTOMER', onboardingCompleted: false }, '/cars'),
    '/onboarding?redirect=%2Fcars',
  );
  assert.equal(buildLoginUrl({ redirect: '/cars' }), '/login?redirect=%2Fcars');
  assert.equal(buildRegisterUrl({ redirect: '/cars' }), '/register?redirect=%2Fcars');
});

test('RentCarMarketingPage uses --pd-* tokens, safe redirects, and preserves CarsPage', () => {
  const marketing = readRepoFile('src/pages/RentCarMarketingPage.tsx');
  assert.match(marketing, /buildLoginUrl\(\{ redirect: redirectTarget \}\)/);
  assert.match(marketing, /buildRegisterUrl\(\{ redirect: redirectTarget \}\)/);
  assert.match(marketing, /Rent a Car/);
  assert.doesNotMatch(marketing, /\/api\/cars/);
  assert.doesNotMatch(marketing, /\/api\/bookings/);
  assert.doesNotMatch(marketing, /slate-|#111315|#F5F6F8|#32BB78/);

  const carsApp = readRepoFile('src/pages/CarsPage.tsx');
  assert.match(carsApp, /\/api\/cars\?/);
  assert.match(carsApp, /<CarCard/);
});

test('Printable receipt and print-hidden dashboard chrome are properly wired', () => {
  const workspaceIndex = readRepoFile('src/components/workspace/index.ts');
  assert.match(workspaceIndex, /BookingReceiptContent/);
  assert.match(workspaceIndex, /BookingReceiptModal/);

  const receiptSrc = readRepoFile('src/components/workspace/BookingReceipt.tsx');
  assert.match(receiptSrc, /window\.print\(\)/);
  assert.match(receiptSrc, /Official Payment Receipt/);
  assert.doesNotMatch(receiptSrc, /slate-|#111315|#F5F6F8|#32BB78/);

  const bookingDetails = readRepoFile('src/pages/BookingDetailsPage.tsx');
  assert.match(bookingDetails, /BookingReceiptContent/);
  assert.match(bookingDetails, /BookingReceiptModal/);
  assert.match(bookingDetails, /hidden print:block/);
  assert.match(bookingDetails, /print:hidden/);

  const shellSrc = readRepoFile('src/components/DashboardShell.tsx');
  assert.match(shellSrc, /print:hidden/);
  assert.match(shellSrc, /print:bg-white/);

  const cssSrc = readRepoFile('src/index.css');
  assert.match(cssSrc, /@media print/);
});

test('CSV exports are wired across customer, driver, owner, and admin payment/audit views', () => {
  for (const file of [
    'src/pages/CustomerDashboard.tsx',
    'src/pages/DriverDashboard.tsx',
    'src/pages/OwnerDashboard.tsx',
    'src/components/workspace/AdminPaymentsLedgerPanel.tsx',
    'src/components/workspace/AdminAuditLogPanel.tsx',
  ]) {
    const src = readRepoFile(file);
    assert.match(src, /downloadCsv\(/, `${file} should call downloadCsv`);
    assert.match(src, /Export CSV/, `${file} should render an Export CSV button`);
  }
});

test('Moura rebranding and active authenticated service navigation are wired consistently', () => {
  const logoSrc = readRepoFile('src/components/ProDriversLogo.tsx');
  assert.match(logoSrc, />[\s\S]*Moura[\s\S]*</);
  assert.match(logoSrc, /MouraLogo/);

  const htmlSrc = readRepoFile('index.html');
  assert.match(htmlSrc, /<title>Moura/);
  assert.doesNotMatch(htmlSrc, /ProDrivers/i);

  const sidebarSrc = readRepoFile('src/components/workspace/DashboardSidebar.tsx');
  assert.match(sidebarSrc, /aria-label="Moura home"/);
  assert.match(sidebarSrc, /useLocation/);
  assert.match(sidebarSrc, /aria-current=\{linkActive \? 'page' : undefined\}/);

  const frameSrc = readRepoFile('src/components/workspace/ServiceWorkspaceFrame.tsx');
  assert.match(frameSrc, /DashboardShell/);
  assert.match(frameSrc, /hidePageHeader/);
});
