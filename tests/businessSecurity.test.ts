import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getBusinessWorkspacePermissions,
  isRfqDeadlineActive,
  toPublicRfq,
} from '../src/lib/businessSecurity.ts';

test('workspace permissions follow least-privilege role boundaries', () => {
  assert.deepEqual(getBusinessWorkspacePermissions('business_owner'), {
    canViewBookings: true, canViewLeads: true, canViewTeam: true, canViewRfqs: true,
  });
  assert.deepEqual(getBusinessWorkspacePermissions('business_manager'), {
    canViewBookings: true, canViewLeads: true, canViewTeam: true, canViewRfqs: true,
  });
  assert.deepEqual(getBusinessWorkspacePermissions('sales_staff'), {
    canViewBookings: false, canViewLeads: true, canViewTeam: false, canViewRfqs: true,
  });
  assert.deepEqual(getBusinessWorkspacePermissions('support_staff'), {
    canViewBookings: true, canViewLeads: false, canViewTeam: false, canViewRfqs: false,
  });
  assert.deepEqual(getBusinessWorkspacePermissions('unknown'), {
    canViewBookings: false, canViewLeads: false, canViewTeam: false, canViewRfqs: false,
  });
  assert.deepEqual(getBusinessWorkspacePermissions(null), {
    canViewBookings: false, canViewLeads: false, canViewTeam: false, canViewRfqs: false,
  });
});

test('public RFQ serialization removes buyer name and direct contact identifiers', () => {
  const publicRfq = toPublicRfq({
    id: 17,
    buyerName: 'Buyer Example',
    buyerEmail: 'buyer@example.org',
    buyerPhone: '+251900000000',
    title: 'Medical equipment procurement',
    quotations: [{ supplierId: 4, price: '1000 ETB' }],
  });

  assert.deepEqual(publicRfq, {
    id: 17,
    title: 'Medical equipment procurement',
    quotations: [{ supplierId: 4, price: '1000 ETB' }],
  });
  assert.equal('buyerName' in publicRfq, false);
  assert.equal('buyerEmail' in publicRfq, false);
  assert.equal('buyerPhone' in publicRfq, false);
});

test('RFQ deadline validation accepts future ISO dates through end of day', () => {
  const now = new Date('2026-12-01T15:00:00.000Z');
  assert.equal(isRfqDeadlineActive('2026-12-01', now), true);
  assert.equal(isRfqDeadlineActive('2026-12-02', now), true);
  assert.equal(isRfqDeadlineActive('2026-11-30', now), false);
  assert.equal(isRfqDeadlineActive('not-a-date', now), false);
  assert.equal(isRfqDeadlineActive('2026-02-30', now), false);
});

test('RFQ timestamp deadlines are checked against the current instant', () => {
  const now = new Date('2026-12-01T15:00:00.000Z');
  assert.equal(isRfqDeadlineActive('2026-12-01T15:01:00.000Z', now), true);
  assert.equal(isRfqDeadlineActive('2026-12-01T14:59:00.000Z', now), false);
});
