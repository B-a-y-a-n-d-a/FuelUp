# Gamma prompt — FuelUp pitch deck

In Gamma choose **Create new → Paste in text → Presentation**, paste everything below the line, and set: **12 cards**, tone **confident / concise**, audience **hackathon judges**, image style **minimal, high-contrast product photography (petrol forecourts, phones, South African everyday life)**.

---

Create a 12-card investor-style pitch deck for a hackathon final. Do not pad it with filler cards — every card must earn its place. The live product demo happens immediately AFTER this deck, so card 8 must hand off to it and the deck must build toward it.

**Product:** FuelUp — a Mini App inside the MTN MoMo wallet that lets someone send money that can only be spent on fuel.

**Event:** MoMo Mini App Hackathon 2026, Johannesburg. Track 3 — Travel and Mobility. Hackathon slogan: **"Build at Maximum Velocity"** — use it on the title card, the demo hand-off card, and the closing card only. Never as a headline.

**Visual direction:** MTN MoMo brand identity. MTN yellow #FFCC00, near-black #141414, white surfaces, warm grey #F4F4F4, teal #0F766E for success states. Near-black text on yellow — never white on yellow, never yellow on white. Dark cards for the title, the GCash card, the demo hand-off and the close; light cards in between. Money figures are always the largest element on any card they appear on, formatted like R500.00. Clean fintech, not playful. No stock-photo clichés of handshakes or generic businesspeople.

---

**Card 1 — Title**
FuelUp. Headline: "Money that can only become fuel." Subhead: a MoMo Mini App that turns a transfer into purpose-locked fuel credit — bought with MoMo, redeemed at the pump, visible to the sender. Label: Track 3 · Travel and Mobility. Footer: Build at Maximum Velocity.

**Card 2 — The problem**
Big stat treatment: "R500 sent → R200 reaches the tank." Cash and card cannot enforce intent. Three groups feel it daily: parents and remitters sending petrol money with no way to make it reach the tank; small fleet owners handing out cash to drivers every morning then arguing about receipts; informal operators — scholar transport, delivery bakkies, driving schools — running their single largest variable cost on cash and trust. Close the card: in South Africa earmarked sending is already the cultural norm, and nothing enforces it.

**Card 3 — The solution**
Five numbered steps, left to right: **Buy** — sender buys fuel value from their MoMo wallet via the Collections API. **Lock** — value is held as a voucher locked to FUEL against the recipient's phone number. **Show** — recipient opens FuelUp and shows a QR code at the pump. **Scan** — the attendant scans it and charges the litres actually filled. **See** — the sender's feed shows where and when, proof rather than a promise. Pull-quote: "The lock is the feature. It is the sender's money and the sender's anxiety — so the sender is the customer, not the recipient."

**Card 4 — This model is already proven (make this card visually strong)**
FuelUp is not a new idea; it is a localisation of two mobile-money businesses that already worked. **GCash, Philippines** is the hero of this card: the country's dominant mobile wallet scaled in-app fuel payments and fuel vouchers with major forecourt retailers, proving that a high-frequency, high-anxiety expense is what pulls people into a wallet and keeps them there — fuel is the wedge, the wallet is the business. **Fawry, Egypt** as supporting evidence: became a national fintech by digitising specific, named, recurring payments rather than generic transfers — naming the purpose is what created the habit. Close: South Africa has the same conditions — an informal transport economy, earmarked sending, and a wallet that already owns the rails.

**Card 5 — Why this can only exist inside MoMo**
Four capabilities needed simultaneously, and only a wallet has all four: **Collection** — pull funds from the sender's wallet on demand. **Escrow-style holding** — value sits locked between purchase and redemption, in neither party's spendable balance. **Merchant settlement** — pay a third party the consumer never directly pays. **Multi-party permissions** — sender, holder and merchant each see and act on a different slice of one transaction. Close: no combination of SMS, EFT or a standalone app reproduces this without rebuilding a payments network. FuelUp is MoMo-native, not MoMo-hosted.

**Card 6 — What we shipped in 24 hours**
Three large stat callouts: **LIVE** — MoMo Collections running against production, with real PIN approvals and real money, not sandbox. **R0.15** — the smallest real transaction we put through production, proof rather than a mock. **3** — roles working end to end: sender, recipient, attendant. Architecture line: React Mini App → Node/Express API → Postgres voucher ledger. Then state plainly and without spin: the Collections API buys the credit and is live in production; the Disbursements API settles the merchant and is fully wired but simulated, because the shared hackathon credentials return 403 on that product — and every simulated settlement is flagged in the database as mocked, so the audit trail stays honest.

**Card 7 — Built like money software**
The parts a payments judge will poke at. **Integer cents, never floats** — R143.50 is stored as 14350; decimals exist only at the API edge. **The database enforces redemption** — one atomic UPDATE claims the voucher, so a double scan touches zero rows and returns a clean conflict instead of racing in application code. **Partial redemption** — fill R200 of a R500 voucher and come back for the rest, with the full draw history kept. **Failure cannot swallow money** — if settlement fails the amount returns to the voucher automatically, so a station outage costs the customer nothing. **The token only ever reaches the holder** — senders never receive it, otherwise they could redeem their own gift.

**Card 8 — Demo hand-off (dark, minimal, high energy)**
Headline: "Let's run it." Subhead: two phones, real MoMo, 90 seconds. Five short beats: Nomsa buys fuel credit and gifts it to Sipho; she approves the MoMo PIN on her own handset; Sipho's phone shows the voucher QR; the attendant scans it and charges the fill; Nomsa's feed updates with where and when. Footer: Build at Maximum Velocity.

**Card 9 — How it makes money**
Three revenue lines available immediately: **transaction fee** on gifted vouchers, the transaction FuelUp exists to enable (consumers); **subscription** for Driver Wallets, replacing the shoebox of receipts for small fleets (businesses); **merchant-funded discounts** in exchange for guaranteed prepaid volume, the GCash playbook (retailers). Then the strategic line: the roadmap is credit — purpose-locked spend history is exactly the signal MoMo needs to extend fuel advances, lending against an expense that already knows what it will be spent on.

**Card 10 — What comes next**
Framed as deliberate scope decisions, not omissions. **Driver Wallets** — per-driver weekly fuel budgets and an automatic per-vehicle log. **Rotating QR codes** — the voucher QR regenerates every few minutes so a screenshot goes stale immediately. **Merchant network** — beyond one seeded forecourt: onboarding, settlement reconciliation, pump-level integration. **Trip Prepay** — route-aware fuel and toll estimates, pre-loaded before departure.

**Card 11 — Close (dark)**
FuelUp. "Money that can only become fuel." It is impossible without payment rails, it solves real leakage for families and the informal transport economy, and it is the same play GCash already ran in the Philippines — localised, and running on MoMo today. Build at Maximum Velocity. Track 3 · Travel and Mobility.

**Card 12 — Q&A backup (not presented, held in reserve)**
Four questions with tight answers. *Why wouldn't the recipient just want cash?* It is the sender's money and the sender's anxiety; the lock is the feature and the sender is the customer. *What stops cash-out with a friendly attendant?* Settlement is merchant-side, not consumer cash-out; collusion surfaces as merchant volume anomalies and dies at pump-level reconciliation. *Isn't this just a gift card?* A gift card is single-merchant and single-use; this is wallet-native, works across participating merchants, supports recurring budgets, and builds lendable spend history. *What if someone screenshots the QR?* It is voucher-scoped and dies when the balance is spent, never a standing credential — rotating tokens are the next hardening step.
