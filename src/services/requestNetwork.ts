import { db } from '../db/index.ts';
import { businessRfqs, businessDirectory } from '../db/schema.ts';
import { eq, desc } from 'drizzle-orm';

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
  // RFQs are discoverable in the public marketplace, but buyer contact details are private.
  return rows.map(({ buyerEmail: _buyerEmail, buyerPhone: _buyerPhone, ...publicRfq }) => publicRfq);
}

export async function addQuotationToRfq(rfqId: number, quote: {
  supplierId: number;
  /** Legacy caller field accepted for compatibility; canonical supplierName is always loaded from businessDirectory. */
  supplierName?: string;
  price: string;
  quantity: string;
  specifications: string;
  deliveryTerms: string;
  warranty: string;
  validityPeriod: string;
  verificationStatus: string;
}) {
  const [rfq] = await db.select().from(businessRfqs).where(eq(businessRfqs.id, rfqId));
  if (!rfq) throw new Error('RFQ not found');
  const [supplier] = await db.select({
    id: businessDirectory.id,
    name: businessDirectory.name,
  }).from(businessDirectory).where(eq(businessDirectory.id, quote.supplierId)).limit(1);
  if (!supplier) throw new Error('Supplier business not found');

  const currentQuotes = (rfq.quotations as Array<any>) || [];
  const updatedQuotes = [...currentQuotes, {
    ...quote,
    supplierName: supplier.name,
    verificationStatus: 'unverified',
    submittedAt: new Date().toISOString(),
  }];

  const [updated] = await db.update(businessRfqs)
    .set({
      quotations: updatedQuotes,
      status: 'matched',
    })
    .where(eq(businessRfqs.id, rfqId))
    .returning();

  return updated;
}
