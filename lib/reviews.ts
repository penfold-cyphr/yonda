// Mock guide reviews — keyed by tenant slug, replaced by DB data once available.

export type GuideReview = { author: string; rating: number; body: string; date: string };

const MOCK_REVIEWS: Record<string, GuideReview[]> = {
  barbados: [
    { author: 'Sarah M.', rating: 5, body: 'Completely changed how I experienced the island. The rum shop list alone is worth it.', date: 'Mar 2025' },
    { author: 'James T.', rating: 4, body: 'Great local tips you won\'t find in any travel mag. The fish cutter spot at Oistins is a must.', date: 'Jan 2025' },
  ],
  'speightstown-food': [
    { author: 'Priya K.', rating: 5, body: 'Followed this route on a Tuesday morning — every single stop was exactly as described. The cou-cou was unreal.', date: 'Apr 2025' },
    { author: 'Thomas B.', rating: 5, body: 'Alicia clearly knows every inch of Speightstown. The blue-painted rum bar at the end of the route is a gem.', date: 'Feb 2025' },
  ],
  'east-coast-hiking': [
    { author: 'Claudia R.', rating: 5, body: 'The geo unlock on Bathsheba cliff was a magical moment. Felt like the guide was walking with me.', date: 'Mar 2025' },
    { author: 'David N.', rating: 4, body: 'Content popped up exactly when I needed it — at the top of the path with the best view.', date: 'Dec 2024' },
  ],
  'shoreditch-graffiti': [
    { author: 'Hannah W.', rating: 5, body: 'Walked it twice in one weekend and half the walls had already changed. Dele\'s notes on who painted what made it.', date: 'May 2025' },
    { author: 'Josh P.', rating: 4, body: 'Great route — ended with a 2am salt beef beigel exactly as instructed. No complaints.', date: 'Apr 2025' },
  ],
  'nyc-hiphop': [
    { author: 'Denise R.', rating: 5, body: 'Amateur Night at the Apollo was electric. Andre\'s stories give every stop weight.', date: 'Jun 2025' },
    { author: 'Kwame A.', rating: 5, body: 'The Bronx museum listening stations had me in there three hours. This guide is the real history.', date: 'May 2025' },
  ],
  cropover: [
    { author: 'Monique J.', rating: 5, body: 'Scanned my first QR at the calypso tent and got the full back-story on the performer. Incredible experience.', date: 'Aug 2024' },
    { author: 'Leon F.', rating: 5, body: 'The AR overlay at Spring Garden showed me the history of each costume band. My kids were obsessed.', date: 'Aug 2024' },
  ],
};

export function getMockReviews(slug: string): GuideReview[] {
  return MOCK_REVIEWS[slug] ?? [];
}

export function avgRating(reviews: { rating: number }[]) {
  if (!reviews.length) return 0;
  return reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
}

export function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}
