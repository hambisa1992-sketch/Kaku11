import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { businessRfqs, businessDirectory } from '../db/schema.ts';
import { isRfqDeadlineActive, toPublicRfq } from '../lib/businessSecurity.ts';

export interface RfqInput {
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  category: string;
  title: string;
  requirements: string;
  specifications?: Record<string, unknown>;
  budget?: string;
  deliveryLocation: string;
  deadline: string;
}

export async function createRfq(input: RfqInput) {
  if (!isRfqDeadlineActive(input.deadline)) {
    throw new Error('RFQ_DEADLINE_INVALID_OR_EXPIRED');
  }
  const [created] = await db.insert(businessRfqs).values({
    buyerName: input.buyerName,
    buyerEmail: input.buyerEmail,
    buyerPhone: input.buyerPhone,
    category: input.category,
    title: input.title,
    requirements: input.requirements,
    specifications: input.specifications || {},
    budget: input.budget || null,
    deliveryLocation: input.deliveryLocation,
    deadline: input.deadline,
    status: 'open',
    quotations: [],
  }).returning();
  return created;
}

export async function getRfqs() {
  const rows = await db.select().from(businessRfqs).orderBy(desc(businessRfqs.createdAt));
  return rows.map(toPublicRfq);
}

/**
 * Appends a quotation in one atomic PostgreSQL UPDATE. Concurrent suppliers
 * cannot overwrite one another, and the WHERE clause prevents duplicate
 * supplier bids or bids against RFQs closed/expired while the request waited.
 */
export async function addQuotationToRfq(rfqId: number, quote: {
  supplierId: number;
  price: string;
  quantity: string;
  specifications: string;
  deliveryTerms: string;
  warranty: string;
  validityPeriod: string;
}) {
  const [rfq] = await db.select().from(businessRfqs).where(eq(businessRfqs.id, rfqId)).limit(1);
  if (!rfq) throw new Error('RFQ_NOT_FOUND');
  if (!['open', 'matched'].includes(rfq.status)) throw new Error('RFQ_NOT_OPEN');
  if (!isRfqDeadlineActive(rfq.deadline)) throw new Error('RFQ_DEADLINE_PASSED');

  const [supplier] = await db.select({
    id: businessDirectory.id,
    name: businessDirectory.name,
  }).from(businessDirectory).where(eq(businessDirectory.id, quote.supplierId)).limit(1);
  if (!supplier) throw new Error('SUPPLIER_NOT_FOUND');

  const quotation = {
    ...quote,
    supplierName: supplier.name,
    verificationStatus: 'unverified',
    submittedAt: new Date().toISOString(),
  };

  const [updated] = await db.update(businessRfqs)
    .set({
      quotations: sql`COALESCE(${businessRfqs.quotations}, '[]'::jsonb) || ${JSON.stringify(quotation)}::jsonb`,
      status: 'matched',
    })
    .where(and(
      eq(businessRfqs.id, rfqId),
      inArray(businessRfqs.status, ['open', 'matched']),
      sql`${businessRfqs.deadline} >= TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD')`,
      sql`NOT EXISTS (
        SELECT 1
        FROM jsonb_array_elements(COALESCE(${businessRfqs.quotations}, '[]'::jsonb)) AS existing_quote(item)
        WHERE existing_quote.item->>'supplierId' = ${String(quote.supplierId)}
      )`,
    ))
    .returning();

  if (updated) return updated;

  // Explain a rejected conditional update without leaking buyer details.
  const [latest] = await db.select().from(businessRfqs).where(eq(businessRfqs.id, rfqId)).limit(1);
  if (!latest) throw new Error('RFQ_NOT_FOUND');
  if (!['open', 'matched'].includes(latest.status)) throw new Error('RFQ_NOT_OPEN');
  if (!isRfqDeadlineActive(latest.deadline)) throw new Error('RFQ_DEADLINE_PASSED');
  const alreadyQuoted = ((latest.quotations as Array<{ supplierId?: number }> | null) || [])
    .some((existing) => Number(existing.supplierId) === quote.supplierId);
  if (alreadyQuoted) throw new Error('SUPPLIER_ALREADY_QUOTED');
  throw new Error('RFQ_QUOTATION_CONFLICT');
}
