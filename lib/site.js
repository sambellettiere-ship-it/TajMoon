// Site-wide settings. Environment variables on the host override these.
module.exports = {
    SITE_URL: (process.env.SITE_URL || 'https://www.tajmahalnightviewing.com').replace(/\/$/, ''),
    SITE_NAME: process.env.SITE_NAME || 'Taj Night Viewing Planner',
    GA_ID: process.env.GA_MEASUREMENT_ID || '',
    VIATOR_PID: process.env.VIATOR_PID || 'P00290472',
    VIATOR_MCID: process.env.VIATOR_MCID || '42383',
    VRBO_CAMREF: process.env.VRBO_CAMREF || '1101l5F4b9',
    REDIRECT_DOMAINS: {},
    SISTER_SITES: [
        { label: 'Bioluminescent bay calendars', url: 'https://www.bioluminescencecalendar.com/' },
        { label: 'Puerto Rico bio bays', url: 'https://www.prbiobayplanner.com/' }
    ]
};
