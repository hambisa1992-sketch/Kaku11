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
  supplierName: string;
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

  const currentQuotes = (rfq.quotations as Array<any>) || [];
  const updatedQuotes = [...currentQuotes, { ...quote, submittedAt: new Date().toISOString() }];

  const [updated] = await db.update(businessRfqs)
    .set({
      quotations: updatedQuotes,
      status: 'matched',
    })
    .where(eq(businessRfqs.id, rfqId))
    .returning();

  return updated;
}
