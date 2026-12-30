// Which cards count as "travel cards", and what the Travel Cards page shows for each.
// Everything is derived from cards.json, so a new card is picked up automatically.

const hasNoForeignFee = (card) =>
  card.perks.some((p) => /no foreign transaction|no fees of any kind/i.test(p.name))

// Earns points or miles (not cash back, not "no rewards") and charges no foreign transaction fee.
export const isTravelCard = (card) =>
  !/^(cash back|daily cash|no rewards)/i.test(card.pointsProgram.name) && hasNoForeignFee(card)

// Perk names that start with "No " record something the card lacks.
const perksMatching = (card, pattern) =>
  card.perks.filter((p) => !/^no /i.test(p.name) && pattern.test(p.name))

const rateNumber = (rate) => parseFloat(rate.rate) || 0

// Highest rate on a travel category, falling back to the card's best rate overall.
function bestTravelRate(card) {
  const rates = card.pointsProgram.earningRates
  const travel = rates.filter((r) => /travel|flight|hotel|airline/i.test(r.category))
  return [...(travel.length ? travel : rates)].sort((a, b) => rateNumber(b) - rateNumber(a))[0]
}

export function travelSummary(card) {
  const partners = card.partnerships?.transferPartners
  return {
    card,
    bestRate: bestTravelRate(card),
    lounge: perksMatching(card, /lounge|priority pass|admirals/i).length > 0,
    globalEntry: perksMatching(card, /global entry|tsa precheck/i).length > 0,
    insurance: perksMatching(card, /trip |travel insurance|travel accident|travel and shopping|baggage|luggage/i).length > 0,
    credits: perksMatching(card, /(travel|airline|hotel|chauffeur).*credit|annual hotel benefit/i).map((p) => p.name),
    partnerCount: (partners?.airlines?.length ?? 0) + (partners?.hotels?.length ?? 0),
  }
}
