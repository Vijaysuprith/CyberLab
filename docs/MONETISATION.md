# Making SkillDeck pay for itself

Principle: **learning stays free.** Every challenge, visualiser, glossary entry and the community are free
forever. Money comes from things that cost us to run or take a lot of work to build, the same split LeetCode
uses (free problems and contests; paid company-tagged questions, official solutions, interview simulations,
faster judge). LeetCode Premium is US$35 a month or US$159 a year (late 2026), which is out of reach for most
Indian students, so SkillDeck prices for them.

## Plans (shown on #plans, nothing on sale yet)

| | Free | Pro (planned) | Campus (planned) |
|---|---|---|---|
| Price | ₹0 | ₹149/month or ₹999/year | per college, club or batch |
| All challenges, lessons, editorials | yes | yes | yes |
| Algorithm Lab, glossary, careers, Daily Cyber Lab | yes | yes | yes |
| Chat, ideas, reviews, leaderboards | yes | yes | yes |
| Timed mock assessments (online-round style) | | yes | yes |
| Advanced track packs (hard DSA sets, red-team and DFIR scenarios) | | yes | yes |
| Server judge and container labs (when they launch) | | yes | yes |
| Personal study plan from weak topics | | yes | yes |
| Private contests, cohort dashboard for faculty | | | yes |

Prices are a starting guess. The **"I would use this"** buttons record interest per member
(`plan_interest` table, migration 0004); super admins see the totals on #plans. Launch Pro only when enough
people say they want it.

Never sell: certificates, marks, "job guaranteed", or ranks. Never show ads inside lessons.

## Other income that fits

- **Campus partnerships**: placement cells and coding/security clubs pay for a private batch space.
- **Sponsored, clearly labelled challenge packs** from companies (e.g. a cloud provider's free-tier lab), with
  editorial control staying with SkillDeck.
- **Hiring-partner "talent pool"**, opt-in only, much later.

## How payments will work (technical plan)

1. Razorpay (India: UPI, cards, net banking; supports subscriptions). **Needs Vijay**: Razorpay account, KYC,
   bank account, and a website with About, Contact, Pricing, Terms, Privacy and Refund pages (all now live at
   #about, #contact, #plans, #terms, #privacy, #refunds; review them before applying).
2. A Supabase Edge Function creates the subscription and receives Razorpay's webhook, checks its signature, and
   sets `profiles.plan = 'pro'` and `plan_until`. Only that function (service role) can write those columns; the
   browser can never grant itself Pro.
3. Paid content checks `plan` in Postgres functions, the same way roles are enforced today.
4. Google Play's payments policy generally requires Play Billing for digital goods sold inside an Android app
   (some regions allow alternative billing). Check the current policy before the Play Store app sells anything;
   the simplest start is a free Play Store app with purchases on the website only where the policy allows it.

Sources: [LeetCode pricing summary](https://prachub.com/resources/leetcode-pricing),
[Razorpay business website requirements](https://razorpay.com/docs/payments/dashboard/account-settings/business-website-details)
