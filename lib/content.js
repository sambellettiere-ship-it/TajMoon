// Copy, tours and FAQ. Rules are from the ASI's official pages:
// https://tajmahal.gov.in/night-view.aspx and https://tajmahal.gov.in/faqs.aspx
module.exports = {
    rules: [
        ['Which nights', 'The full moon night plus the two nights before and the two nights after it: up to 5 nights a month.'],
        ['Closed', 'Every Friday (the whole monument is closed on Fridays) and during the month of Ramadan (Ramzan).'],
        ['Hours', '8:00 PM–11:59 PM in 8 batches of up to 50 people, 30 minutes each. Some guides list 8:30 PM–12:30 AM, so go by the time on your ticket.'],
        ['Capacity', 'At most 400 visitors per night.'],
        ['Tickets', 'Online on the ASI portal (asi.paygov.org.in) from 7 days before, or at the ASI office, 22 Mall Road, Agra, the day before.'],
        ['Price', 'Indian adult ₹510, foreign adult ₹750, child (3–15) ₹500.'],
        ['On the night', 'Report to Shilpgram, near the East Gate, 30 minutes before your batch for security. Carry photo ID.']
    ],
    tours: [
        { label: 'Taj Mahal sunrise tours from Delhi', text: 'Taj Mahal sunrise tour from Delhi', note: 'Stay over in Agra after a night viewing and see the same marble at sunrise.', gyg: 'https://www.getyourguide.com/taj-mahal-l4856/' },
        { label: 'Agra day trips from Delhi', text: 'Agra day trip from Delhi', note: 'Most visitors come from Delhi, about 3–4 hours by road or under 2 hours by express train.', gyg: 'https://www.getyourguide.com/agra-l824/' },
        { label: 'Taj Mahal guided tours in Agra', text: 'Taj Mahal guided tour Agra', note: '' }
    ],
    // Shown in place of the ticket link when a night sells out.
    planB: [
        { label: 'Mehtab Bagh sunset view', text: 'Mehtab Bagh sunset Taj Mahal', gyg: 'https://www.getyourguide.com/mehtab-bagh-l146358/', note: 'The garden across the Yamuna faces the Taj head-on. Around the full moon, the moon is already up by sunset, before the garden closes.' },
        { label: 'Taj Mahal sunrise tour', text: 'Taj Mahal sunrise tour Agra', gyg: 'https://www.getyourguide.com/taj-mahal-l4856/', note: 'The marble turns pink, then white. Day tickets are sold at the gates and online.' },
        { label: 'Agra evening tours', text: 'Agra evening tour', note: '' }
    ],
    addOns: [
        { label: 'Agra Fort & Mehtab Bagh', text: 'Agra Fort Mehtab Bagh', note: 'Mehtab Bagh, across the river, has the classic sunset view of the Taj.' },
        { label: 'Fatehpur Sikri', text: 'Fatehpur Sikri', note: 'About an hour from Agra.' },
        { label: 'Golden Triangle tours (Delhi–Agra–Jaipur)', text: 'Golden Triangle tour', note: '' }
    ],
    stays: [
        { label: 'Stays in Agra near the Taj Mahal', where: 'Agra, Uttar Pradesh, India' }
    ],
    faq: [
        ['Can you visit the Taj Mahal at night?', 'Yes, on up to five nights a month: the full moon night and the two nights on either side. Night viewing is closed on Fridays and during Ramadan. Visitors enter in 30-minute batches of up to 50 people between 8 PM and midnight.'],
        ['How do I book Taj Mahal night viewing tickets?', 'Tickets go on sale 7 days before the date on the ASI portal, asi.paygov.org.in, or can be bought the day before at the Archaeological Survey of India office, 22 Mall Road, Agra. Only 400 tickets are sold per night, so book as soon as sales open.'],
        ['Which night viewing batch is best?', 'The one when the moon is highest. On nights before the full moon, the moon is already high at 8 PM, so any batch works. On the nights after the full moon it rises later, so early batches can have the moon barely above the horizon. Tap a night on the calendar to see each batch rated.'],
        ['Why is there no night viewing in some months?', 'Night viewing stops during Ramadan, and any night that falls on a Friday is skipped because the Taj Mahal is closed on Fridays. In 2027, Ramadan covers the February full moon, so there\'s no night viewing that month.'],
        ['How close do you get to the Taj at night?', 'Night visitors view the Taj from the red sandstone platform near the main gate, not from the mausoleum itself. Bring binoculars if you have them, and expect security checks similar to a daytime visit.'],
        ['What if night viewing tickets are sold out?', 'Each batch has only 50 places, so popular nights sell out online. The ASI office at 22 Mall Road sells tickets the day before, but there\'s no guarantee any are left. The best fallback is Mehtab Bagh, the garden across the river, which has a clear view of the Taj at sunset and moonrise.'],
        ['Is the weather a problem?', 'Winter nights (December–January) can be foggy around Agra, and July–September is monsoon season with frequent cloud. The calendar shows a cloud and visibility forecast for the next 16 days.'],
        ['Is this an official ASI site?', 'No. This is an independent planner. Dates follow the ASI\'s published rule, but the ASI confirms each month\'s nights and can change or cancel them; always check the booking portal.']
    ]
};
