import { REQUEST_TYPES } from "./data"
// Activity: every email, text and call the agents handled. Synthetic data only.
import type { Stage } from "./data"

export type ActivityChannel = "Email" | "Inbound call" | "Outbound call" | "Text message"
export type ActivityStatus = "needs" | "prog" | "done" | "fail" | "ign"
export type ActivityLine = { who: string; text: string }
export type ActivityMsg = { who: string; addr: string; time: string; body: string; draft?: boolean }
export type ActivityStep = { title: string; sub: string; mark?: "ok" | "bad" | "wait" }

export type ActivityRow = {
  id: string
  agent: string
  when: string
  channel: ActivityChannel
  from: string
  customer: string
  about: string
  type: string
  stage: Stage
  status: ActivityStatus
  note?: string
  ref: string
  by: string
  statusNote: string
  length?: string
  ask?: string
  cta?: string
  asked: string
  did: string
  lines?: ActivityLine[]
  msgs?: ActivityMsg[]
  steps: ActivityStep[]
  /** Workflows this email or call was part of (a run of each). */
  workflows?: string[]
}

export const STATUS_LABEL: Record<ActivityStatus, string> = {
  needs: "Needs you",
  prog: "In progress",
  done: "Done",
  fail: "Couldn't finish",
  ign: "Ignored",
}

export const STATUS_DOT: Record<ActivityStatus, string> = {
  needs: "bg-amber-600",
  prog: "bg-sky-600",
  done: "bg-green-600",
  fail: "bg-red-600",
  ign: "bg-zinc-400",
}

export type FilterKey = "agent" | "channel" | "status" | "type" | "workflow"
export const FILTER_MENUS: { key: FilterKey; title: string; opts: string[] }[] = [
  { key: "agent", title: "Agent", opts: ["Email and texts", "Inbound phone line", "Carrier check calls", "OS&D check calls", "Catalog updates"] },
  { key: "channel", title: "Channel", opts: ["Email", "Inbound call", "Outbound call", "Text message"] },
  { key: "status", title: "Status", opts: ["needs", "prog", "done", "fail", "ign"] },
  {
    key: "type",
    title: "Situation",
    // Every situation in the Playbook, so Playbook can link here filtered to any one of them.
    opts: REQUEST_TYPES.map((t) => t.name),
  },
  {
    key: "workflow",
    title: "Workflow",
    // Workflow pages link here to show the emails and calls their runs made.
    opts: ["Email classification", "Damage report follow-up", "Grouping BOLs", "Late load updates", "OS&D phone check", "Missed call follow-up"],
  },
]

/** Where each row's call to action goes in Needs you. */
export const INBOX_LINK: Record<string, string> = {
  r0: "/inbox?filter=call&item=c1",
  r1: "/inbox?item=r4",
  r3: "/inbox?item=r2",
  r4: "/inbox?item=r1",
  r6: "/inbox?item=r3",
  r8: "/inbox",
  w3: "/agents/osd",
  w5: "/inbox",
}


// Emails and calls made by workflow runs. The newest work, so they sit at the top.
const EC = ["Email classification"]
const RUN_ROWS: ActivityRow[] = [
  { id: 'w1', agent: 'Email and texts', when: 'Today, 10:42 AM', channel: 'Email', from: 'Dana Brooks', customer: 'Dana Brooks, Bluefin Supply',
    about: 'Rate for 2 pallets Chicago to Dallas', type: 'Rate request', stage: 'Autopilot', status: 'done', workflows: EC,
    ref: 'Quote Q-4471', by: 'Operator', statusNote: 'Quote sent',
    asked: 'A rate for 2 pallets from Chicago to Dallas next week.',
    did: 'Email classification sorted it as a rate request and ran Send rate quote. The quote went out on its own.',
    msgs: [
      { who: 'Dana Brooks', addr: 'dana@example.test', time: 'Today, 10:41 AM', body: 'Hi, can I get a rate for 2 pallets Chicago to Dallas, picking up next Tuesday?' },
      { who: 'The Operator', addr: 'service@example.test', time: 'Today, 10:42 AM', body: 'Hi Dana, 2 pallets Chicago to Dallas picking up Tuesday is $412, quote Q-4471. Reply to book it.' }
    ],
    steps: [
      { title: 'Email received', sub: 'Email classification, part 1' },
      { title: 'Sorted as Rate request', sub: 'Started part 2, Send rate quote' },
      { title: 'Quote sent', sub: 'Q-4471', mark: 'ok' }
    ] },
  { id: 'w2', agent: 'Email and texts', when: 'Today, 10:20 AM', channel: 'Email', from: 'Lee Park', customer: 'Lee Park, Litware',
    about: 'Pickup Thursday from our Dock 2', type: 'New pickup request', stage: 'Shadow', status: 'done', workflows: EC,
    ref: 'Pickup 88290', by: 'Operator', statusNote: 'Pickup booked',
    asked: 'A pickup on Thursday from Dock 2.',
    did: 'Email classification sorted it as a pickup request and ran Book a pickup. Pickup 88290 is booked in Acme.',
    msgs: [
      { who: 'Lee Park', addr: 'lee@example.test', time: 'Today, 10:19 AM', body: 'Please schedule a pickup Thursday from Dock 2, 4 pallets.' },
      { who: 'The Operator', addr: 'service@example.test', time: 'Today, 10:21 AM', body: 'Hi Lee, pickup 88290 is booked for Thursday, Dock 2, 4 pallets.' }
    ],
    steps: [
      { title: 'Email received', sub: 'Email classification, part 1' },
      { title: 'Sorted as Pickup request', sub: 'Started part 5, Book a pickup' },
      { title: 'Pickup 88290 booked', sub: 'Number sent to Lee Park', mark: 'ok' }
    ] },
  { id: 'w3', agent: 'OS&D check calls', when: 'Today, 7:10 AM', channel: 'Outbound call', from: 'Fabrikam Foods', customer: 'Fabrikam Foods receiving, Dock 4',
    about: 'Call to confirm a crushed pallet', type: 'Damage report', stage: 'Autopilot', status: 'fail', workflows: [...EC, 'Damage report follow-up'],
    ref: 'PRO 0300100456', by: 'OS&D check calls', statusNote: "Couldn't place the call. Its number (555) 010-0199 can no longer place calls.",
    asked: 'Call Fabrikam Foods receiving to confirm the crushed pallet on PRO 0300100456.',
    did: "Tried to call, but the agent's number can no longer place calls. Nobody has been told about the damage yet. Pick another number on the agent, then run it again.",
    ask: 'Pick another number on OS&D check calls, then run it again from the workflow.',
    cta: 'Fix the agent',
    steps: [
      { title: 'Started by Damage report follow-up', sub: 'Email classification, part 4' },
      { title: 'Calling (555) 010-0420', sub: 'From (555) 010-0199' },
      { title: "Couldn't place the call", sub: 'The number can no longer place calls', mark: 'bad' }
    ] },
  { id: 'w4', agent: 'Email and texts', when: 'Today, 7:10 AM', channel: 'Email', from: 'Morgan Diaz', customer: 'Morgan Diaz, Fabrikam Foods',
    about: 'Crushed pallet on PRO 0300100456', type: 'Damage report', stage: 'Autopilot', status: 'done', workflows: [...EC, 'Damage report follow-up'],
    ref: 'PRO 0300100456', by: 'Operator', statusNote: 'Sorted and handed to Damage report follow-up',
    asked: 'Report of 1 crushed pallet delivered Oct 10.',
    did: 'Sorted it as a damage report and started Damage report follow-up. That run couldn\'t finish: see the call below.',
    msgs: [
      { who: 'Morgan Diaz', addr: 'morgan@example.test', time: 'Today, 7:09 AM', body: 'One pallet on PRO 0300100456 arrived crushed. Photos attached.' }
    ],
    steps: [
      { title: 'Email received', sub: 'Email classification, part 1' },
      { title: 'Sorted as Damage report', sub: 'Started part 4, Damage report follow-up', mark: 'ok' }
    ] },
  { id: 'w5', agent: 'Email and texts', when: 'Dec 14, 2:01 PM', channel: 'Email', from: 'Swift Lines', customer: 'Swift Lines dispatch (carrier)',
    about: 'BOL for 3 loads (test run)', type: 'BOL request', stage: 'Shadow', status: 'needs', workflows: ['Grouping BOLs'],
    ref: 'Loads 5521, 5524, 5530', by: 'Operator', statusNote: 'The scanned BOL was too blurry to read. Waiting in Needs you.',
    asked: 'Swift Lines replied with a scanned BOL.',
    did: 'Check one thread couldn\'t read the attachment, so it sent it to Needs you for someone to enter the BOL number.',
    ask: 'Enter the BOL number from the scan so the run can finish.',
    cta: 'Open in Needs you',
    msgs: [
      { who: 'Swift Lines', addr: 'dispatch@example.test', time: 'Dec 14, 1:58 PM', body: 'BOL attached for all three loads.' }
    ],
    steps: [
      { title: 'Found by Group threads waiting for a BOL', sub: 'Grouping BOLs, part 4' },
      { title: 'Check one thread', sub: 'Grouping BOLs, part 5' },
      { title: "Couldn't read the attachment", sub: 'Sent to Needs you', mark: 'wait' }
    ] },
  { id: 'w6', agent: 'Email and texts', when: 'Dec 14, 10:05 AM', channel: 'Email', from: 'Northwind Freight', customer: 'Northwind Freight dispatch (carrier)',
    about: 'BOL request for 6 loads (test run)', type: 'BOL request', stage: 'Shadow', status: 'done', workflows: ['Grouping BOLs'],
    ref: '6 loads', by: 'Operator', statusNote: 'Sent to the test inbox',
    asked: 'Nothing. Grouping BOLs wrote to the carrier.',
    did: 'Grouped 6 loads for Northwind Freight into one email asking for their BOLs. Test run, so it went to the test inbox.',
    msgs: [
      { who: 'The Operator', addr: 'service@example.test', time: 'Dec 14, 10:05 AM', body: 'Hi, could you send the BOLs for these 6 loads: 5501, 5503, 5507, 5510, 5512, 5515? Thank you.' }
    ],
    steps: [
      { title: 'Grouped by Group new loads by carrier', sub: 'Grouping BOLs, part 2' },
      { title: 'First email to one carrier', sub: 'Grouping BOLs, part 3', mark: 'ok' }
    ] },
]

export const ACTIVITY: ActivityRow[] = [...RUN_ROWS,
  { id: 'r0', agent: 'Inbound phone line', when: 'Oct 12, 3:40 PM', channel: 'Inbound call', from: 'Casey Nguyen', customer: 'Casey Nguyen, Contoso Retail',
    about: 'Reschedule pickup 9800777', type: 'Confirmation on a pickup', stage: 'Shadow', status: 'needs',
    ref: 'Pickup 9800777', by: 'Inbound phone line, waiting for a person', statusNote: 'Call to return', length: '1:18',
    ask: 'Call Casey back and move the pickup to Friday morning. The phone line can\'t change pickups.', cta: 'Open in Needs you',
    asked: 'To move pickup 9800777 from Thursday to Friday morning.',
    did: 'Took the request and told Casey someone would call back today.',
    lines: [
      { who: 'Phone line', text: 'Acme Logistics, how can I help?' },
      { who: 'Casey Nguyen', text: 'I need to move pickup 9800777 to Friday morning.' },
      { who: 'Phone line', text: 'I can\'t change pickups myself, but I\'ll have someone call you back today to move it.' },
      { who: 'Casey Nguyen', text: 'Okay, thanks.' }
    ],
    steps: [
      { title: 'Call answered', sub: 'Inbound phone line · Oct 12, 3:40 PM' },
      { title: 'Recognized a pickup change', sub: 'The phone line cannot change pickups' },
      { title: 'Promised a call back', sub: 'Added to Needs you' },
      { title: 'Waiting for someone to call back', sub: 'In Needs you', mark: 'wait' }
    ] },
  { id: 'r1', agent: 'Email and texts', when: 'Oct 9, 8:33 AM', channel: 'Email', from: 'Alex Rivera', customer: 'Alex Rivera, Northwind Traders',
    about: 'Driver on time for pickup 9800123?', type: 'ETA or status request', stage: 'Review', status: 'needs',
    ref: 'Pickup 9800123', by: 'Operator, waiting for approval', statusNote: 'Reply drafted, waiting for approval',
    ask: 'Approve the reply before it goes out. ETA or status requests are in Review, so every reply waits for a person.', cta: 'Review in Needs you',
    asked: 'Whether the driver will make today\'s pickup window for 9800123.',
    did: 'Looked up the pickup in dispatch, found it assigned to a driver for today, and drafted a reply confirming the window.',
    msgs: [
      { who: 'Alex Rivera', addr: 'alex@example.test', time: 'Oct 9, 8:33 AM', body: 'Hi,\nIs the driver still on time for pickup 9800123 today? Our dock closes at 4.\nThanks,\nAlex' },
      { who: 'The Operator', addr: 'To alex@example.test', time: 'Drafted 8:34 AM', draft: true, body: 'Hi Alex,\nYes, pickup 9800123 is assigned and scheduled for today between 1:00 and 3:00 PM, before your dock closes.\nThanks,\nAcme Logistics' }
    ],
    steps: [
      { title: 'Email received', sub: 'Gmail · Oct 9, 8:33 AM' },
      { title: 'Recognized as ETA or status request', sub: 'Matched a rule in the Playbook' },
      { title: 'Looked up pickup 9800123', sub: 'Dispatch · assigned for today' },
      { title: 'Drafted a reply', sub: 'Oct 9, 8:34 AM' },
      { title: 'Waiting for approval', sub: 'In Needs you', mark: 'wait' }
    ] },
  { id: 'r2', agent: 'Email and texts', when: 'Oct 9, 8:21 AM', channel: 'Email', from: 'Alex Rivera', customer: 'Alex Rivera, Northwind Traders',
    about: 'pickup 9900456', type: 'Confirmation on a pickup', stage: 'Shadow', status: 'prog',
    ref: 'Pickup 9900456', by: 'Your team', statusNote: 'Watching for your team\'s reply',
    ask: 'This situation is in Shadow, so the Operator sends nothing. It predicted a reply and will compare it with what your team sends.', cta: '',
    asked: 'Confirmation that pickup 9900456 is scheduled.',
    did: 'Predicted your team would confirm the pickup for Oct 10. Nothing was sent.',
    msgs: [
      { who: 'Alex Rivera', addr: 'alex@example.test', time: 'Oct 9, 8:21 AM', body: 'Can you confirm this got scheduled?\nAlex' }
    ],
    steps: [
      { title: 'Email received', sub: 'Gmail · Oct 9, 8:21 AM' },
      { title: 'Recognized as Confirmation on a pickup', sub: 'Shadow stage, nothing is sent' },
      { title: 'Predicted a reply', sub: 'Confirm the pickup for Oct 10' },
      { title: 'Watching for your team\'s reply', sub: 'Will compare once it is sent', mark: 'wait' }
    ] },
  { id: 'r3', agent: 'Email and texts', when: 'Oct 9, 8:20 AM', channel: 'Email', from: 'Alex Rivera', customer: 'Alex Rivera, Northwind Traders',
    about: 'Pickup yesterday', type: 'New situation', stage: 'Learn', status: 'needs',
    ref: 'None found', by: 'Not handled yet', statusNote: 'New kind of request',
    ask: 'Name this situation. The Operator has not seen this kind of request before, so it is in Learn.', cta: 'Name it in Needs you',
    asked: 'Why yesterday\'s pickup did not happen. No pickup number was given.',
    did: 'Could not match it to a situation it knows. Nothing was sent.',
    msgs: [
      { who: 'Alex Rivera', addr: 'alex@example.test', time: 'Oct 9, 8:20 AM', body: 'Hi,\nWe had a pickup scheduled yesterday and nobody came. What happened?\nAlex' }
    ],
    steps: [
      { title: 'Email received', sub: 'Gmail · Oct 9, 8:20 AM' },
      { title: 'No matching situation', sub: 'Added to Learn as a new situation' },
      { title: 'Waiting for a name', sub: 'In Needs you', mark: 'wait' }
    ] },
  { id: 'r4', agent: 'Email and texts', when: 'Oct 8, 1:02 PM', channel: 'Email', from: 'Alex Rivera', customer: 'Alex Rivera, Northwind Traders',
    about: 'Pricing on our last shipment', type: 'New situation', stage: 'Learn', status: 'needs',
    ref: 'None found', by: 'Not handled yet', statusNote: 'New kind of request',
    ask: 'Name this situation. The Operator has not seen this kind of request before, so it is in Learn.', cta: 'Name it in Needs you',
    asked: 'The price charged on their most recent shipment.',
    did: 'Could not match it to a situation it knows. Nothing was sent.',
    msgs: [
      { who: 'Alex Rivera', addr: 'alex@example.test', time: 'Oct 8, 1:02 PM', body: 'Can you send over the pricing on our last shipment?\nAlex' }
    ],
    steps: [
      { title: 'Email received', sub: 'Gmail · Oct 8, 1:02 PM' },
      { title: 'No matching situation', sub: 'Added to Learn as a new situation' },
      { title: 'Waiting for a name', sub: 'In Needs you', mark: 'wait' }
    ] },
  { id: 'r5', agent: 'Email and texts', when: 'Oct 8, 1:01 PM', channel: 'Email', from: 'Alex Rivera', customer: 'Alex Rivera, Northwind Traders',
    about: 'PRO 0300100123 Freight Charges', type: 'New situation', stage: 'Learn', status: 'done',
    ref: 'PRO 0300100123', by: 'Operator, approved by Jordan Lee', statusNote: 'Forwarded after Jordan Lee approved',
    asked: 'A question about the freight charges on PRO 0300100123.',
    did: 'Suggested forwarding it to billing. Jordan Lee approved, and it went to your escalation contact.',
    msgs: [
      { who: 'Alex Rivera', addr: 'alex@example.test', time: 'Oct 8, 1:01 PM', body: 'Hi,\nCan someone explain the freight charges on PRO 0300100123? They look higher than quoted.\nAlex' },
      { who: 'The Operator', addr: 'To billing@example.test', time: 'Oct 8, 1:48 PM', body: 'Forwarded: a freight charge question on PRO 0300100123 from Alex Rivera at Northwind Traders.' }
    ],
    steps: [
      { title: 'Email received', sub: 'Gmail · Oct 8, 1:01 PM' },
      { title: 'Operator suggested forwarding to billing', sub: 'A freight charge question is outside the pickup desk\'s work.' },
      { title: 'Waited 46 min for approval', sub: 'Approved by Jordan Lee at 1:48 PM' },
      { title: 'Forwarded to your escalation contact', sub: 'Oct 8, 1:48 PM', mark: 'ok' }
    ] },
  { id: 'r6', agent: 'Email and texts', when: 'Oct 8, 9:00 AM', channel: 'Email', from: 'Alex Rivera', customer: 'Alex Rivera, Northwind Traders',
    about: 'PRO for pickup 9900456', type: 'PRO tracking request', stage: 'Shadow', status: 'fail',
    note: 'The PRO lookup timed out.', ref: 'Pickup 9900456', by: 'Operator', statusNote: 'The PRO lookup timed out',
    ask: 'The Operator could not look up the PRO, so it made no prediction. Your team still needs to reply.', cta: 'Open in Needs you',
    asked: 'The PRO number assigned to pickup 9900456.',
    did: 'Tried to look up the PRO in the Acme system. The lookup timed out twice.',
    msgs: [
      { who: 'Alex Rivera', addr: 'alex@example.test', time: 'Oct 8, 9:00 AM', body: 'What PRO did pickup 9900456 get?\nAlex' }
    ],
    steps: [
      { title: 'Email received', sub: 'Gmail · Oct 8, 9:00 AM' },
      { title: 'Recognized as PRO tracking request', sub: 'Shadow stage, nothing is sent' },
      { title: 'PRO lookup timed out', sub: 'Tried twice', mark: 'bad' }
    ] },
  { id: 'r7', agent: 'Inbound phone line', when: 'Oct 8, 8:58 AM', channel: 'Inbound call', from: 'Casey Nguyen', customer: 'Casey Nguyen, Contoso Retail',
    about: 'Is my pickup confirmed for tomorrow?', type: 'Confirmation on a pickup', stage: 'Shadow', status: 'done',
    ref: 'Pickup 9800777', by: 'Jordan Lee', statusNote: 'Your team handled it. The prediction matched.', length: '1:42',
    asked: 'Whether tomorrow\'s pickup is confirmed.',
    did: 'Listened in Shadow and predicted Jordan would confirm the pickup. Jordan did, so the prediction counts as a match.',
    lines: [
      { who: 'Jordan Lee', text: 'Acme Logistics, this is Jordan.' },
      { who: 'Casey Nguyen', text: 'Hi, it\'s Casey at Contoso. Is our pickup confirmed for tomorrow morning?' },
      { who: 'Jordan Lee', text: 'Let me check. What\'s the pickup number?' },
      { who: 'Casey Nguyen', text: '9800777.' },
      { who: 'Jordan Lee', text: 'Got it. It\'s confirmed for tomorrow between 8 and 11.' },
      { who: 'Casey Nguyen', text: 'Perfect, thank you.' }
    ],
    steps: [
      { title: 'Call received', sub: 'Phone · Oct 8, 8:58 AM' },
      { title: 'Recognized as Confirmation on a pickup', sub: 'Shadow stage, nothing is said' },
      { title: 'Predicted: confirm the pickup window', sub: 'Pickup 9800777' },
      { title: 'Your team\'s answer matched', sub: 'Counts toward moving to Review', mark: 'ok' }
    ] },
  { id: 'r8', agent: 'Email and texts', when: 'Oct 7, 11:37 AM', channel: 'Email', from: 'Alex Rivera', customer: 'Alex Rivera, Northwind Traders',
    about: 'Pickup', type: 'ETA or status request', stage: 'Review', status: 'fail',
    note: 'No draft reply was ready to send.', ref: 'None found', by: 'Operator', statusNote: 'No draft reply was ready to send',
    ask: 'The email had no pickup number, so the Operator could not draft a reply. Someone needs to answer Alex.', cta: 'Open in Needs you',
    asked: 'An update on a pickup, with no pickup number.',
    did: 'Could not find which pickup Alex meant, so no reply was drafted.',
    msgs: [
      { who: 'Alex Rivera', addr: 'alex@example.test', time: 'Oct 7, 11:37 AM', body: 'Any update on the pickup?' }
    ],
    steps: [
      { title: 'Email received', sub: 'Gmail · Oct 7, 11:37 AM' },
      { title: 'Recognized as ETA or status request', sub: 'Matched a rule in the Playbook' },
      { title: 'No pickup number found', sub: 'No draft reply was ready to send', mark: 'bad' }
    ] },
  { id: 'r9', agent: 'Email and texts', when: 'Oct 6, 9:30 AM', channel: 'Email', from: 'Alex Rivera', customer: 'Alex Rivera, Northwind Traders',
    about: 'Status of pickup 9800123', type: 'ETA or status request', stage: 'Review', status: 'done',
    ref: 'Pickup 9800123', by: 'Operator, approved by Jordan Lee', statusNote: 'Sent after Jordan Lee approved',
    asked: 'The status of pickup 9800123.',
    did: 'Looked up the pickup, drafted a reply, and sent it after Jordan Lee approved it as written.',
    msgs: [
      { who: 'Alex Rivera', addr: 'alex@example.test', time: 'Oct 6, 9:30 AM', body: 'What\'s the status of pickup 9800123?\nAlex' },
      { who: 'The Operator', addr: 'To alex@example.test', time: 'Sent 9:52 AM', body: 'Hi Alex,\nPickup 9800123 is scheduled for Oct 9. We will send the PRO once it is picked up.\nThanks,\nAcme Logistics' }
    ],
    steps: [
      { title: 'Email received', sub: 'Gmail · Oct 6, 9:30 AM' },
      { title: 'Looked up pickup 9800123', sub: 'Dispatch · scheduled for Oct 9' },
      { title: 'Drafted a reply', sub: 'Oct 6, 9:31 AM' },
      { title: 'Sent after Jordan Lee approved', sub: 'Approved as written', mark: 'ok' }
    ] },
  { id: 'r10', agent: 'Email and texts', when: 'Oct 6, 7:51 AM', channel: 'Text message', from: 'Sam Patel', customer: 'Sam Patel, Northwind Traders',
    about: 'POD for PRO 0100200333', type: 'Proof of delivery request', stage: 'Review', status: 'done',
    ref: 'PRO 0100200333', by: 'Operator, edited by Taylor Morgan', statusNote: 'Sent after Taylor Morgan edited and approved',
    asked: 'A copy of the proof of delivery for PRO 0100200333.',
    did: 'Found the signed delivery receipt and drafted a reply. Taylor Morgan edited the wording and sent it.',
    msgs: [
      { who: 'Sam Patel', addr: '[phone number]', time: 'Oct 6, 7:51 AM', body: 'Can I get the POD for PRO 0100200333?' },
      { who: 'The Operator', addr: 'To Sam Patel', time: 'Sent 8:05 AM', body: 'Hi Sam, here is the signed proof of delivery for PRO 0100200333: [link]' }
    ],
    steps: [
      { title: 'Text received', sub: 'Oct 6, 7:51 AM' },
      { title: 'Found the delivery receipt', sub: 'PRO 0100200333' },
      { title: 'Drafted a reply', sub: 'Oct 6, 7:52 AM' },
      { title: 'Sent after Taylor Morgan edited it', sub: 'Changed the wording', mark: 'ok' }
    ] },
  { id: 'r11', agent: 'Carrier check calls', when: 'Oct 5, 1:21 PM', channel: 'Outbound call', from: 'Carrier First', customer: 'Carrier First dispatch (partner carrier)',
    about: 'Call to check the driver\'s ETA', type: 'ETA or status request', stage: 'Review', status: 'done',
    ref: 'Pickup 9800555', by: 'Operator, approved by Jordan Lee', statusNote: 'Got the ETA and added it to the reply', length: '2:05',
    asked: 'The Operator called the partner carrier to get a driver ETA for a customer\'s pickup.',
    did: 'Called Carrier First dispatch, got the ETA, and added it to the customer reply for approval.',
    lines: [
      { who: 'Dispatcher', text: 'Carrier First dispatch.' },
      { who: 'The Operator', text: 'Hi, this is the assistant for Acme Logistics. I\'m calling about pickup 9800555. Can you share the driver\'s ETA?' },
      { who: 'Dispatcher', text: 'One sec. The driver is about 30 minutes out.' },
      { who: 'The Operator', text: 'Thank you. Is the pickup still on for today?' },
      { who: 'Dispatcher', text: 'Yes, still today.' },
      { who: 'The Operator', text: 'Great, thanks for your help.' }
    ],
    steps: [
      { title: 'Called Carrier First dispatch', sub: 'Phone · Oct 5, 1:21 PM' },
      { title: 'Got the driver ETA', sub: 'About 30 minutes out' },
      { title: 'Added the ETA to the customer reply', sub: 'Sent after Jordan Lee approved', mark: 'ok' }
    ] },
  { id: 'r12', agent: 'Email and texts', when: 'Oct 5, 10:12 AM', channel: 'Email', from: 'Northwind auto-reply', customer: 'Northwind Traders',
    about: 'Out of office: Re: pickup 9800123', type: 'Auto-reply or out of office', stage: 'Review', status: 'ign',
    ref: 'Pickup 9800123', by: 'Operator', statusNote: 'Nothing to do',
    asked: 'Nothing. This was an automatic out-of-office reply.',
    did: 'Recognized the auto-reply and took no action.',
    msgs: [
      { who: 'Northwind auto-reply', addr: 'noreply@example.test', time: 'Oct 5, 10:12 AM', body: 'I am out of the office until Monday and will reply when I return.' }
    ],
    steps: [
      { title: 'Email received', sub: 'Gmail · Oct 5, 10:12 AM' },
      { title: 'Recognized as an auto-reply', sub: 'No action needed', mark: 'ok' }
    ] }
];

/** A row's situation. Rows the Operator couldn't match yet ("New situation") count under the Learn situation they started. */
export const situationOf = (r: ActivityRow) =>
  r.type === "New situation" ? (REQUEST_TYPES.find((t) => t.stage === "Learn" && t.line === r.about)?.name ?? r.type) : r.type
