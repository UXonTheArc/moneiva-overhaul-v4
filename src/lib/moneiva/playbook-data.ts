// Playbook data that is not shared with other sections. Synthetic.
import { DOCS } from "@/lib/moneiva/data"

const RATE = DOCS[1].name
const ROUTE = DOCS[0].name
const DOCKS = DOCS[2].name
const EMAIL = "Your email history"

export type Fact = { text: string; src: string }
export type KnowsGroup = { name: string; facts: Fact[] }

const CITIES = [
  "Miami", "Atlanta", "Dallas", "Houston", "Memphis", "Nashville", "Charlotte", "Orlando", "Tampa", "Jacksonville",
  "Birmingham", "New Orleans", "Little Rock", "Louisville", "Columbus", "Indianapolis", "Chicago", "St. Louis",
  "Kansas City", "Oklahoma City", "Austin", "San Antonio", "Phoenix", "Denver", "Raleigh", "Richmond",
]
const HOURS = ["8:00 AM to 4:30 PM", "7:00 AM to 5:00 PM", "6:00 AM to 3:00 PM"]

/** What the Operator knows: 48 facts from documents and email history. */
export const KNOWS: KnowsGroup[] = [
  {
    name: "Rules and fees",
    facts: [
      { text: "Shipments valued over USD 100,000 are High Value Cargo and must be disclosed before dispatch.", src: RATE },
      { text: "Liftgate service is an extra charge and must be asked for at booking.", src: RATE },
      { text: "Residential deliveries carry an extra fee.", src: RATE },
      { text: "Storage starts after 2 free days at the terminal.", src: RATE },
      { text: "A reweigh fee applies when the weight on the BOL is wrong.", src: RATE },
    ],
  },
  {
    name: "How carriers work",
    facts: [
      { text: "Acme drivers finish deliveries first, then start pickups.", src: EMAIL },
      { text: "A PRO number that doesn't pull up in Acme usually means the freight hasn't been picked up yet.", src: EMAIL },
      { text: "Pickups booked after 2 PM usually go out the next day.", src: EMAIL },
      { text: "Customers often send a pickup number instead of a PRO.", src: EMAIL },
      { text: 'Your team signs replies "Customer Service Team".', src: EMAIL },
      { text: "Billing questions go to the billing team, not the pickup desk.", src: EMAIL },
      { text: "Your team asks for a reference before looking up a pickup.", src: EMAIL },
      { text: "Reschedules are handled by phone.", src: EMAIL },
      { text: "Northwind freight over 10 pallets ships as a full truckload.", src: ROUTE },
      { text: "Northwind wants a call 30 minutes before delivery.", src: ROUTE },
      { text: "Northwind store deliveries need an appointment.", src: ROUTE },
      { text: "The Northwind PO number is the main reference.", src: ROUTE },
      { text: "Northwind does not take Saturday deliveries.", src: ROUTE },
      { text: "Pallets must be no taller than 72 inches.", src: ROUTE },
      { text: "Hazmat freight needs its paperwork before pickup.", src: ROUTE },
      { text: "Damaged freight must be reported within 24 hours.", src: ROUTE },
      { text: "The Northwind routing guide applies to all their stores.", src: ROUTE },
    ],
  },
  {
    name: "Sites and docks",
    facts: CITIES.map((c, i) => ({ text: `${c} dock, [address]: open ${HOURS[i % 3]}.`, src: DOCKS })),
  },
]

export const FACT_COUNT = KNOWS.reduce((n, g) => n + g.facts.length, 0)

/** Learn types link to the matching "name this situation" item in Needs you. */
export const LEARN_INBOX_ITEM: Record<string, string> = {
  "Pickup status without a reference": "n1",
  "Freight charges inquiry by PRO": "n2",
  "Freight charges on an existing shipment": "n3",
}

/** What each document taught the Operator, so people can check it line by line. */
export const factsFrom = (doc: string) => KNOWS.flatMap((g) => g.facts.filter((f) => f.src === doc).map((f) => ({ ...f, group: g.name })))

/** The document the mockup "uploads" when someone clicks Upload documents. */
export const NEW_DOC = {
  name: "Holiday closures 2026.pdf",
  kind: "PDF",
  facts: [
    { text: "All docks are closed on Thanksgiving Day, Nov 26.", group: "Sites and docks" },
    { text: "Pickups booked for Nov 27 run on a half-day schedule, 8:00 AM to 12:00 PM.", group: "Sites and docks" },
    { text: "The Miami dock is closed Dec 24 to Dec 26.", group: "Sites and docks" },
    { text: "Customers get a holiday notice 5 business days before a closure.", group: "How carriers work" },
  ],
}


/**
 * Playbook summaries: for each situation, the latest real example told as a short story.
 * The question (what the customer asked), the steps taken (and who took them), and the result.
 * Who acts follows the stage: in Learn and Shadow your team does the work, in Review the Operator drafts and a person approves.
 */
export type StepBy = "Operator" | "Team" | "System"
export type SituationStory = {
  asked: string
  from: string
  when: string
  steps: { by: StepBy; text: string }[]
  result: string
  outcome: "sent" | "team" | "waiting" | "escalated" | "none"
}

const T = (text: string) => ({ by: "Team" as const, text })
const O = (text: string) => ({ by: "Operator" as const, text })
const S = (text: string) => ({ by: "System" as const, text })

export const STORIES: Record<string, SituationStory> = {
  "Pickup status without a reference": {
    asked: "Hi, we had a pickup scheduled yesterday from our Dallas dock. Can you tell me if it was picked up?",
    from: "Morgan Diaz, Northwind",
    when: "Oct 15, 9:12 AM",
    steps: [O("Read the email. Found no PRO, pickup or PO number."), O("Could not match it to a situation it knows."), T("Jordan Lee asked the customer for the pickup number, then looked it up in Acme.")],
    result: "Your team replied by hand. The Operator listed it as a new situation to name.",
    outcome: "team",
  },
  "Freight charges inquiry by PRO": {
    asked: "Can you send pricing on our last shipment? PRO 0300100456.",
    from: "Sam Patel, Bluefin Supply",
    when: "Oct 14, 3:40 PM",
    steps: [O("Read the email and found PRO 0300100456."), O("Could not match it to a situation it knows."), T("Taylor Morgan forwarded it to billing.")],
    result: "Billing replied with the charges. Waiting for your team to name this situation.",
    outcome: "team",
  },
  "Freight charges on an existing shipment": {
    asked: "PRO 0300100123 Freight Charges. Please confirm the total, we were quoted less.",
    from: "Riley Chen, Harbor Goods",
    when: "Oct 13, 11:05 AM",
    steps: [O("Read the email and found PRO 0300100123."), O("Could not match it to a situation it knows."), T("Jordan Lee checked the invoice and sent it to billing.")],
    result: "Billing is handling it. Waiting for your team to name this situation.",
    outcome: "team",
  },
  "PRO tracking request": {
    asked: "Where is PRO 0300100789? It was due Tuesday.",
    from: "Alex Romero, Contoso Retail",
    when: "Oct 15, 8:30 AM",
    steps: [O("Predicted: look up the PRO in Acme and reply with the status."), T("Jordan Lee looked up the PRO in Acme. Out for delivery today."), T("Replied with the status and ETA.")],
    result: "Your team's reply matched the Operator's prediction. 6 of 6 matched, so it's ready to move to Review.",
    outcome: "team",
  },
  "Confirmation on a pickup": {
    asked: "Just confirming the pickup for tomorrow at our Memphis warehouse is still on.",
    from: "Jamie Brooks, Fabrikam",
    when: "Oct 14, 4:10 PM",
    steps: [O("Predicted: find the pickup in Acme and confirm the window."), T("Taylor Morgan found pickup 88213 in Acme."), T("Replied to confirm 8:00 AM to 12:00 PM.")],
    result: "Matched. It needs more emails before it can move up.",
    outcome: "team",
  },
  "Billing or rate dispute": {
    asked: "We were charged a liftgate fee but didn't ask for one. Please remove it.",
    from: "Drew Kim, Tailspin Toys",
    when: "Oct 13, 2:22 PM",
    steps: [O("Predicted: don't quote anything and forward to billing (your rule)."), T("Jordan Lee forwarded it to billing.")],
    result: "Matched. Billing is reviewing the charge.",
    outcome: "team",
  },
  "Delivery bounce notice": {
    asked: "Undeliverable: Delivery update for PRO 0300100555",
    from: "Mail delivery system",
    when: "Oct 15, 7:02 AM",
    steps: [O("Recognized a bounced email but predicted nothing."), T("Taylor Morgan found a new address for the customer and re-sent the update.")],
    result: "Your team fixed it by hand. The Operator recognized 5 of these but hasn't learned what to do yet.",
    outcome: "team",
  },
  "Missed pickup recovery": {
    asked: "Your driver never showed up for our pickup today. We close at 4.",
    from: "Casey Nguyen, Woodgrove",
    when: "Oct 14, 1:48 PM",
    steps: [O("Predicted: rebook for tomorrow morning."), T("Jordan Lee called dispatch and got a driver there today."), T("Replied with the new pickup time.")],
    result: "Didn't match. Your team got a same-day pickup, which the Operator didn't predict.",
    outcome: "team",
  },
  "New pickup request": {
    asked: "Please schedule a pickup for 6 pallets from Atlanta on Friday. BOL attached.",
    from: "Jesse Ward, Litware",
    when: "Oct 15, 10:15 AM",
    steps: [O("Predicted: book the pickup in Acme for Friday and send the number."), T("Taylor Morgan booked pickup 88290 in Acme."), T("Replied with the pickup number.")],
    result: "Matched. 4 of 6 so far.",
    outcome: "team",
  },
  "Reconsignment request": {
    asked: "We need to change the delivery address on PRO 0300100611 to our Tampa store.",
    from: "Quinn Rivera, Northwind",
    when: "Oct 12, 9:40 AM",
    steps: [O("Predicted: update the address and confirm."), T("Jordan Lee checked the reconsignment fee first and got the customer's OK."), T("Updated the address in Acme.")],
    result: "Didn't match. Your team asked about the fee before changing it.",
    outcome: "team",
  },
  "Document request or correction": {
    asked: "The weight on our BOL is wrong. It should be 1,240 lb, not 2,140.",
    from: "Avery Scott, Bluefin Supply",
    when: "Oct 13, 10:55 AM",
    steps: [O("Predicted: correct the BOL and send the new copy."), T("Taylor Morgan corrected the weight in Acme and sent the new BOL.")],
    result: "Matched. 2 of 4 so far.",
    outcome: "team",
  },
  "Delivery appointment": {
    asked: "Can we set a delivery appointment for Thursday afternoon at the Raleigh store?",
    from: "Rowan Hale, Northwind",
    when: "Oct 14, 11:30 AM",
    steps: [O("Predicted: book Thursday 1:00 PM and confirm."), T("Jordan Lee booked Thursday 1:00 PM and called 30 minutes ahead as Northwind wants.")],
    result: "Matched. 3 of 4 so far.",
    outcome: "team",
  },
  "Pickup change request": {
    asked: "Can you move tomorrow's pickup to the afternoon?",
    from: "Morgan Diaz, Northwind",
    when: "Oct 12, 3:05 PM",
    steps: [O("Predicted: move the pickup to 1:00 PM."), T("Taylor Morgan called the customer, since reschedules are handled by phone.")],
    result: "Didn't match. Your team handled it by phone.",
    outcome: "team",
  },
  "Address correction": {
    asked: "The consignee address on PRO 0300100702 is missing the suite number.",
    from: "Sam Patel, Bluefin Supply",
    when: "Oct 11, 9:20 AM",
    steps: [O("Predicted nothing."), T("Jordan Lee added the suite number in Acme and replied.")],
    result: "Your team fixed it. The Operator needs more of these to learn.",
    outcome: "team",
  },
  "ETA or status request": {
    asked: "Any update on PRO 0300100234? Customer is asking for an ETA.",
    from: "Alex Romero, Contoso Retail",
    when: "Oct 15, 9:48 AM",
    steps: [O("Matched it to ETA or status request."), S("Looked up PRO 0300100234 in Acme: out for delivery, ETA 2:00 PM."), O("Drafted a reply with the status and ETA."), T("Taylor Morgan approved it as written.")],
    result: "Reply sent at 9:51 AM, 3 minutes after the email came in.",
    outcome: "sent",
  },
  "Proof of delivery request": {
    asked: "Can you send the POD for PRO 0300100150?",
    from: "Jamie Brooks, Fabrikam",
    when: "Oct 15, 11:02 AM",
    steps: [O("Matched it to Proof of delivery request."), S("Found the signed POD in Acme."), O("Checked your rule: the sender is on the account."), O("Drafted a reply with the POD attached.")],
    result: "Waiting for approval in Needs you.",
    outcome: "waiting",
  },
  "Auto-reply or out of office": {
    asked: "I'm out of the office until Oct 20 with limited access to email.",
    from: "Drew Kim, Tailspin Toys",
    when: "Sep 30, 5:00 PM",
    steps: [O("Matched it to Auto-reply or out of office."), O("Followed your rule: don't reply.")],
    result: "Nothing sent. No emails like this in the last 30 days.",
    outcome: "none",
  },
  "Hold at terminal request": {
    asked: "Please hold PRO 0300100388 at the Houston terminal, we'll pick it up ourselves.",
    from: "Riley Chen, Harbor Goods",
    when: "Oct 14, 10:12 AM",
    steps: [O("Matched it to Hold at terminal request."), S("Set a terminal hold in Acme."), O("Drafted a reply with the terminal address and hours."), T("Jordan Lee approved it as written.")],
    result: "Reply sent. Freight is held in Houston.",
    outcome: "sent",
  },
  "Weight or class inspection": {
    asked: "Why was our shipment reclassed? PRO 0300100477.",
    from: "Casey Nguyen, Woodgrove",
    when: "Oct 13, 1:30 PM",
    steps: [O("Matched it to Weight or class inspection."), S("Found the inspection report in Acme."), O("Drafted a reply explaining the reweigh fee."), T("Taylor Morgan rejected it: inspection questions go to billing.")],
    result: "Rejected. Your team sent it to billing. A rule was suggested.",
    outcome: "escalated",
  },
}
