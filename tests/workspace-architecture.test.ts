import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  getDashboardTabRoute,
  isValidUserRole,
  type UserRole,
} from '../src/lib/routes.ts';
import {
  ROLE_NAV_DEFINITIONS,
  buildRoleNavItems,
  getMarketplaceLinks,
  getRoleSectionLabel,
} from '../src/components/workspace/navigation.ts';

function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf8');
}

const ALL_ROLES: UserRole[] = ['CUSTOMER', 'DRIVER', 'VEHICLE_OWNER', 'ADMIN'];

test('isValidUserRole accepts only the four supported roles', () => {
  for (const role of ALL_ROLES) {
    assert.equal(isValidUserRole(role), true, `Expected valid role: ${role}`);
  }
  for (const invalid of [null, undefined, '', 'customer', 'OWNER', 'SUPER_ADMIN', 42, {}]) {
    assert.equal(isValidUserRole(invalid), false, `Expected invalid role: ${String(invalid)}`);
  }
});

test('getDashboardTabRoute produces role-scoped URL-synced tab routes', () => {
  assert.equal(getDashboardTabRoute('CUSTOMER', 'BOOKINGS'), '/dashboard?tab=bookings');
  assert.equal(getDashboardTabRoute('CUSTOMER', 'PAYMENTS'), '/dashboard?tab=payments');
  assert.equal(getDashboardTabRoute('DRIVER', 'AVAILABILITY'), '/dashboard/driver?tab=availability');
  assert.equal(getDashboardTabRoute('VEHICLE_OWNER', 'VEHICLES'), '/dashboard/owner?tab=vehicles');
  assert.equal(getDashboardTabRoute('ADMIN', 'USERS'), '/admin?tab=users');
});

test('ROLE_NAV_DEFINITIONS, buildRoleNavItems, and getRoleSectionLabel cover all four roles cleanly', () => {
  for (const role of ALL_ROLES) {
    const defs = ROLE_NAV_DEFINITIONS[role];
    assert.ok(defs.length >= 3, `Expected at least 3 nav items for ${role}`);
    assert.equal(
      defs.some((d) => d.id === 'SETTINGS'),
      true,
      `${role} navigation must include SETTINGS`,
    );

    const ids = defs.map((d) => d.id);
    assert.equal(new Set(ids).size, ids.length, `${role} navigation must have unique ids`);

    const built = buildRoleNavItems(role, { [defs[0].id]: 3 });
    assert.equal(built.length, defs.length);
    assert.equal(built[0].badge, 3);
    assert.equal(getRoleSectionLabel(role, defs[0].id), defs[0].sectionLabel);
    assert.equal(getRoleSectionLabel(role, 'UNKNOWN_TAB'), 'Overview');
  }
});

test('getMarketplaceLinks gives customers direct booking shortcuts and others a single Public Marketplace link', () => {
  assert.deepEqual(
    getMarketplaceLinks('CUSTOMER').map((l) => ({ id: l.id, to: l.to })),
    [
      { id: 'drivers', to: '/drivers' },
      { id: 'cars', to: '/cars' },
      { id: 'book', to: '/book' },
    ],
  );

  for (const role of ['DRIVER', 'VEHICLE_OWNER', 'ADMIN', undefined] as const) {
    assert.deepEqual(
      getMarketplaceLinks(role).map((l) => ({ id: l.id, label: l.label, to: l.to })),
      [{ id: 'marketplace', label: 'Public Marketplace', to: '/' }],
    );
  }
});

test('RouteGuards exports ProtectedRoute and RoleGuard aliases and validates user.role', () => {
  const guardsSrc = readRepoFile('src/components/routing/RouteGuards.tsx');
  assert.match(guardsSrc, /isValidUserRole/);
  assert.match(guardsSrc, /export \{ RequireAuthRoute as ProtectedRoute, RequireRoleRoute as RoleGuard \}/);
  assert.doesNotMatch(guardsSrc, /slate-/);
  // Ensure missing/invalid roles render an error state instead of looping
  const matches = guardsSrc.match(/isValidUserRole\(user\.role\)/g) ?? [];
  assert.ok(matches.length >= 3, 'Expected isValidUserRole guard across RequireOnboarding, RequireRole, and OnboardingRoute');
});

test('Workspace barrel exports all standardized layout and feedback primitives', () => {
  const indexSrc = readRepoFile('src/components/workspace/index.ts');
  for (const symbol of [
    'Breadcrumbs',
    'PageHeader',
    'DashboardContent',
    'MetricCard',
    'WorkspaceAlert',
    'WorkspaceSkeleton',
    'DashboardHeader',
    'DashboardNavbar',
    'DashboardSidebar',
    'MobileNavigation',
    'NotificationMenu',
    'ROLE_NAV_DEFINITIONS',
    'buildRoleNavItems',
    'getRoleSectionLabel',
    'getMarketplaceLinks',
  ]) {
    assert.match(indexSrc, new RegExp(`\\b${symbol}\\b`), `workspace/index.ts must export ${symbol}`);
  }
});

test('All authenticated workspaces and modals use unified --pd-* tokens with zero legacy colors', () => {
  const files = [
    'src/pages/CustomerDashboard.tsx',
    'src/pages/DriverDashboard.tsx',
    'src/pages/OwnerDashboard.tsx',
    'src/pages/AdminDashboard.tsx',
    'src/pages/BookingDetailsPage.tsx',
    'src/pages/OnboardingPage.tsx',
    'src/components/DocumentPreviewModal.tsx',
    'src/components/DashboardShell.tsx',
    'src/components/routing/RouteGuards.tsx',
  ];

  const workspaceDir = path.resolve(process.cwd(), 'src/components/workspace');
  for (const file of fs.readdirSync(workspaceDir)) {
    if (/\.(ts|tsx)$/.test(file)) {
      files.push(`src/components/workspace/${file}`);
    }
  }

  for (const file of files) {
    const src = readRepoFile(file);
    assert.doesNotMatch(
      src,
      /#111315|#F5F6F8|#32BB78|var\(--color-primary\)|\bslate-\d+/,
      `${file} must not contain legacy color tokens`,
    );
  }
});

test('All four dashboards share DashboardShell, centralized nav config, WorkspaceAlert, and WorkspaceSkeleton', () => {
  const dashboards = [
    { file: 'src/pages/CustomerDashboard.tsx', role: 'CUSTOMER' },
    { file: 'src/pages/DriverDashboard.tsx', role: 'DRIVER' },
    { file: 'src/pages/OwnerDashboard.tsx', role: 'VEHICLE_OWNER' },
    { file: 'src/pages/AdminDashboard.tsx', role: 'ADMIN' },
  ];

  for (const d of dashboards) {
    const src = readRepoFile(d.file);
    assert.match(src, /<DashboardShell/, `${d.file} must render DashboardShell`);
    assert.match(src, new RegExp(`buildRoleNavItems\\('${d.role}'`), `${d.file} must use buildRoleNavItems('${d.role}')`);
    assert.match(src, new RegExp(`getRoleSectionLabel\\('${d.role}'`), `${d.file} must use getRoleSectionLabel('${d.role}')`);
    assert.match(src, /<WorkspaceAlert/, `${d.file} must use WorkspaceAlert`);
    assert.match(src, /<WorkspaceSkeleton/, `${d.file} must use WorkspaceSkeleton`);
  }
});

test('DashboardShell and workspace modules contain zero duplicate logout entries', () => {
  const shellSrc = readRepoFile('src/components/DashboardShell.tsx');
  assert.match(shellSrc, /export \{ DashboardShell as WorkspaceLayout \}/);

  const workspaceDir = path.resolve(process.cwd(), 'src/components/workspace');
  const targets = [
    'src/components/DashboardShell.tsx',
    ...fs
      .readdirSync(workspaceDir)
      .filter((file) => /\.(ts|tsx)$/.test(file))
      .map((file) => `src/components/workspace/${file}`),
  ];

  for (const file of targets) {
    const src = readRepoFile(file);
    assert.doesNotMatch(src, /\blogout\s*\(/, `${file} must not call logout()`);
    assert.doesNotMatch(src, /\bLogOut\b/, `${file} must not use LogOut icon`);
    assert.doesNotMatch(src, /Sign [Oo]ut/, `${file} must not render Sign out`);
  }
});
