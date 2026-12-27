import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  getDashboardSettingsRoute,
  getWorkspaceLabel,
  isWorkspacePath,
  parseTabParam,
} from '../src/lib/routes.ts';

function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf8');
}

test('getWorkspaceLabel returns consistent labels for all four roles', () => {
  assert.equal(getWorkspaceLabel('CUSTOMER'), 'Customer Workspace');
  assert.equal(getWorkspaceLabel('DRIVER'), 'Driver Workspace');
  assert.equal(getWorkspaceLabel('VEHICLE_OWNER'), 'Fleet Partner Portal');
  assert.equal(getWorkspaceLabel('ADMIN'), 'Operations Admin');
});

test('getDashboardSettingsRoute builds role-specific ?tab=settings links', () => {
  assert.equal(getDashboardSettingsRoute('CUSTOMER'), '/dashboard?tab=settings');
  assert.equal(getDashboardSettingsRoute('DRIVER'), '/dashboard/driver?tab=settings');
  assert.equal(getDashboardSettingsRoute('VEHICLE_OWNER'), '/dashboard/owner?tab=settings');
  assert.equal(getDashboardSettingsRoute('ADMIN'), '/admin?tab=settings');
});

test('parseTabParam resolves case-insensitive valid tabs and safely falls back', () => {
  const tabs = ['BOOKINGS', 'PAYMENTS', 'SETTINGS'] as const;
  assert.equal(parseTabParam('settings', tabs, 'BOOKINGS'), 'SETTINGS');
  assert.equal(parseTabParam('  Payments ', tabs, 'BOOKINGS'), 'PAYMENTS');
  assert.equal(parseTabParam('BOOKINGS', tabs, 'BOOKINGS'), 'BOOKINGS');
  assert.equal(parseTabParam('unknown', tabs, 'BOOKINGS'), 'BOOKINGS');
  assert.equal(parseTabParam('', tabs, 'BOOKINGS'), 'BOOKINGS');
  assert.equal(parseTabParam(null, tabs, 'BOOKINGS'), 'BOOKINGS');
  assert.equal(parseTabParam(undefined, tabs, 'BOOKINGS'), 'BOOKINGS');
});

test('App.tsx reuses isWorkspacePath so /dashboard uses DashboardShell without public Navbar', () => {
  const appSrc = readRepoFile('src/App.tsx');
  assert.match(appSrc, /import \{[\s\S]*isWorkspacePath[\s\S]*\} from '\.\/lib\/routes';/);
  assert.match(appSrc, /const isWorkspaceRoute = isWorkspacePath\(pathname\);/);
  assert.doesNotMatch(appSrc, /pathname\.startsWith\('\/dashboard\/bookings'\)/);
  assert.equal(isWorkspacePath('/dashboard'), true);
});

test('All four dashboards and nested workspace pages use DashboardShell with URL-synced tabs', () => {
  const pages = [
    { file: 'src/pages/CustomerDashboard.tsx', role: 'CUSTOMER' },
    { file: 'src/pages/DriverDashboard.tsx', role: 'DRIVER' },
    { file: 'src/pages/OwnerDashboard.tsx', role: 'VEHICLE_OWNER' },
    { file: 'src/pages/AdminDashboard.tsx', role: 'ADMIN' },
  ];

  for (const page of pages) {
    const src = readRepoFile(page.file);
    assert.match(src, /<DashboardShell/, `${page.file} must render DashboardShell`);
    assert.match(src, /useSearchParams/, `${page.file} must sync active tab with URL query params`);
    assert.match(src, /parseTabParam/, `${page.file} must use parseTabParam`);
    assert.match(
      src,
      new RegExp(`getWorkspaceLabel\\('${page.role}'\\)`),
      `${page.file} must use getWorkspaceLabel('${page.role}')`,
    );
  }

  // CustomerDashboard must no longer bounce completed users to /onboarding or use raw notification redirects
  const customerSrc = readRepoFile('src/pages/CustomerDashboard.tsx');
  assert.doesNotMatch(customerSrc, /to="\/onboarding"/);
  assert.doesNotMatch(customerSrc, /item\.linkUrl\.startsWith\('\/'\)/);
  assert.doesNotMatch(customerSrc, /role="tablist"/);
});

test('BookingDetailsPage and OnboardingPage eliminate dead and bouncing sidebar items', () => {
  const bookingSrc = readRepoFile('src/pages/BookingDetailsPage.tsx');
  assert.match(bookingSrc, /getWorkspaceLabel\(user\?\.role \?\? 'CUSTOMER'\)/);
  assert.doesNotMatch(bookingSrc, /workspaceLabel="Reservations"/);
  assert.match(bookingSrc, /id: 'detail'[\s\S]*isStatic:\s*true/);

  const onboardingSrc = readRepoFile('src/pages/OnboardingPage.tsx');
  assert.match(onboardingSrc, /id: 'onboarding'[\s\S]*isStatic:\s*true/);
  assert.doesNotMatch(onboardingSrc, /label: 'Open Dashboard'/);
});

test('DashboardShell enforces --pd-* tokens, role-aware marketplace links, accessibility, and sole logout entry', () => {
  const shellSrc = readRepoFile('src/components/DashboardShell.tsx');
  const workspaceDir = path.resolve(process.cwd(), 'src/components/workspace');
  const workspaceSrc = fs
    .readdirSync(workspaceDir)
    .filter((file) => /\.(ts|tsx)$/.test(file))
    .map((file) => fs.readFileSync(path.join(workspaceDir, file), 'utf8'))
    .join('\n');
  const composedSrc = `${shellSrc}\n${workspaceSrc}`;

  // Shared branding and tokens
  assert.match(composedSrc, /<ProDriversLogo \/>/);
  assert.match(composedSrc, /--pd-primary/);
  assert.match(composedSrc, /--pd-surface/);
  assert.match(composedSrc, /--pd-border/);
  assert.doesNotMatch(composedSrc, /#111315/);
  assert.doesNotMatch(composedSrc, /#F5F6F8/);

  // Role-aware marketplace links & onboarding guide suppression on /onboarding
  assert.match(composedSrc, /getMarketplaceLinks/);
  assert.match(composedSrc, /if \(role === 'CUSTOMER'\)/);
  assert.match(shellSrc, /!onOnboardingPage/);
  assert.match(composedSrc, /Public Marketplace/);

  // Accessibility contracts
  assert.match(composedSrc, /role="dialog"/);
  assert.match(composedSrc, /aria-modal="true"/);
  assert.match(composedSrc, /aria-expanded=\{mobileMenuOpen\}/);
  assert.match(composedSrc, /aria-expanded=\{open\}/);
  assert.match(composedSrc, /aria-current=\{isActive \? 'page' : undefined\}/);
  assert.match(composedSrc, /addEventListener\('touchstart'/);
  assert.match(composedSrc, /event\.key !== 'Escape'/);
  assert.match(composedSrc, /document\.body\.style\.overflow = 'hidden'/);

  // Sole logout entry remains AccountMenu
  assert.match(composedSrc, /<AccountMenu/);
  assert.doesNotMatch(composedSrc, /\blogout\s*\(/);
  assert.doesNotMatch(composedSrc, /\bLogOut\b/);
  assert.doesNotMatch(composedSrc, /Sign [Oo]ut/);
});

test('Footer dashboard link is role-aware when authenticated', () => {
  const footerSrc = readRepoFile('src/components/Footer.tsx');
  assert.match(footerSrc, /getDashboardRoute\(user\.role\)/);
  assert.match(footerSrc, /getDashboardLabel\(user\.role\)/);
  assert.doesNotMatch(footerSrc, /to="\/dashboard"/);
});
