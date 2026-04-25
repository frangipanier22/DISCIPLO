import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const codes = 'USD,MAD,GBP,CHF,CAD,JPY,CNY,AUD,NZD,AED,INR';
    const res = await fetch(
      `https://api.frankfurter.app/latest?from=EUR&to=${codes}`,
      { next: { revalidate: 3600 } } // cache 1h côté serveur
    );
    if (!res.ok) throw new Error('Frankfurter error');
    const data = await res.json();
    return NextResponse.json({ rates: { EUR: 1, ...data.rates }, date: data.date });
  } catch {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}
