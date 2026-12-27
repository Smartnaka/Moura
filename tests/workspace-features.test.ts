import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ROLE_NAV_DEFINITIONS,
  getRoleSectionLabel,
} from '../src/components/workspace/navigation.ts';
import type { UserRole } from '../src/lib/routes.ts';

function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf8');
}

const ALL_ROLES: UserRole[] = ['CUSTOMER', 'DRIVER', 'VEHICLE_OWNER', 'ADMIN'];

test('Navigation definitions expose Notifications across all roles, Availability for owners, and Payments + Audit for admins', () => {
  for (const role of ALL_ROLES) {
    assert.equal(
      ROLE_NAV_DEFINITIONS[role].some((item) => item.id === 'NOTIFICATIONS'),
      true,
      `${role} must include NOTIFICATIONS`,
    );
    assert.equal(
      getRoleSectionLabel(role, 'NOTIFICATIONS'),
      'Notifications & Alerts',
    );
  }

  assert.equal(
    ROLE_NAV_DEFINITIONS.VEHICLE_OWNER.some((item) => item.id === 'AVAILABILITY'),
    true,
    'VEHICLE_OWNER must include AVAILABILITY',
  );
  assert.equal(
    ROLE_NAV_DEFINITIONS.ADMIN.some((item) => item.id === 'PAYMENTS'),
    true,
    'ADMIN must include PAYMENTS',
  );
  assert.equal(
    ROLE_NAV_DEFINITIONS.ADMIN.some((item) => item.id === 'AUDIT'),
    true,
    'ADMIN must include AUDIT',
  );
});

test('Backend routes protect DELETE /api/owner/availability/:id and GET /api/admin/payments', () => {
  const ownersRoutes = readRepoFile('src/server/routes/owners.routes.ts');
  assert.match(ownersRoutes, /router\.delete\([\s\S]*'\/availability\/:id'[\s\S]*requireAuth[\s\S]*requireRole\('VEHICLE_OWNER',\s*'ADMIN'\)/);

  const ownerRepo = readRepoFile('src/server/repositories/owner.repository.ts');
  assert.match(ownerRepo, /eq\(availabilityBlocks\.targetType,\s*'VEHICLE'\)/);
  assert.match(ownerRepo, /inArray\(availabilityBlocks\.targetId,\s*vehicleIds\)/);

  const ownerController = readRepoFile('src/server/controllers/owners.controller.ts');
  assert.match(ownerController, /parsePositiveIntId\(req\.params\.id\)/);

  const adminRoutes = readRepoFile('src/server/routes/admin.routes.ts');
  assert.match(adminRoutes, /router\.get\([\s\S]*'\/payments'[\s\S]*requireAuth[\s\S]*requireRole\('ADMIN'\)/);

  const adminRepo = readRepoFile('src/server/repositories/admin.repository.ts');
  assert.match(adminRepo, /async getPaymentsLedger\(\)/);
  assert.match(adminRepo, /from\(payments\)/);
  assert.match(adminRepo, /from\(transactions\)/);
});

test('New workspace panels wire to real APIs, use --pd-* tokens, and are exported', () => {
  const barrel = readRepoFile('src/components/workspace/index.ts');
  for (const name of [
    'NotificationsPanel',
    'VehicleAvailabilityPanel',
    'AdminPaymentsLedgerPanel',
    'AdminAuditLogPanel',
  ]) {
    assert.match(barrel, new RegExp(`\\b${name}\\b`));
  }

  const notifPanel = readRepoFile('src/components/workspace/NotificationsPanel.tsx');
  assert.match(notifPanel, /\/api\/notifications/);
  assert.match(notifPanel, /\/api\/account\/me/);
  assert.match(notifPanel, /notificationPrefs/);
  assert.match(notifPanel, /getSafeRedirect/);

  const notifMenu = readRepoFile('src/components/workspace/NotificationMenu.tsx');
  assert.match(notifMenu, /getDashboardTabRoute\(user\.role,\s*'NOTIFICATIONS'\)/);

  const availPanel = readRepoFile('src/components/workspace/VehicleAvailabilityPanel.tsx');
  assert.match(availPanel, /\/api\/owner\/availability/);
  assert.match(availPanel, /method:\s*'DELETE'/);
  assert.match(availPanel, /Fleet Calendar/);

  const paymentsPanel = readRepoFile('src/components/workspace/AdminPaymentsLedgerPanel.tsx');
  assert.match(paymentsPanel, /\/api\/admin\/payments/);
  assert.match(paymentsPanel, /Ledger Transactions/);

  const auditPanel = readRepoFile('src/components/workspace/AdminAuditLogPanel.tsx');
  assert.match(auditPanel, /\/api\/admin\/audit-logs/);
  assert.match(auditPanel, /ALLOWED/);
  assert.match(auditPanel, /DENIED/);
});

test('All four dashboards wire their new tabs cleanly', () => {
  const customer = readRepoFile('src/pages/CustomerDashboard.tsx');
  assert.match(customer, /tab === 'NOTIFICATIONS'/);
  assert.match(customer, /<NotificationsPanel/);

  const driver = readRepoFile('src/pages/DriverDashboard.tsx');
  assert.match(driver, /tab === 'NOTIFICATIONS'/);
  assert.match(driver, /<NotificationsPanel/);

  const owner = readRepoFile('src/pages/OwnerDashboard.tsx');
  assert.match(owner, /tab === 'AVAILABILITY'/);
  assert.match(owner, /<VehicleAvailabilityPanel/);
  assert.match(owner, /tab === 'NOTIFICATIONS'/);
  assert.match(owner, /<NotificationsPanel/);
  assert.match(owner, /availabilityBlocks/);

  const admin = readRepoFile('src/pages/AdminDashboard.tsx');
  assert.match(admin, /tab === 'PAYMENTS'/);
  assert.match(admin, /<AdminPaymentsLedgerPanel/);
  assert.match(admin, /tab === 'AUDIT'/);
  assert.match(admin, /<AdminAuditLogPanel/);
  assert.match(admin, /tab === 'NOTIFICATIONS'/);
  assert.match(admin, /<NotificationsPanel/);
});
