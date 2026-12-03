## AI reflection

1. I used AI to turn the assessment brief into an Angular patient portal and a small Express API.
2. AI helped scaffold the doctor list, booking form, seeded data, and REST endpoints, which gave me a working starting point quickly.
3. I refined the layout against the mockup so the booking form opens as a right-side panel while the doctor list and consultation history remain visible.
4. I also aligned the two dashboard panels and added the history-row chevrons shown in the mockup; the chevrons are visual only.
5. When the app failed to start, I checked the VS Code terminal, traced the issue to ports already in use, and adjusted the local development ports.
6. I added API route-handler tests for doctor listing, consultation history, booking validation, and successful bookings.
7. I added Angular component tests for loading the doctor and history lists and for submitting a booking and refreshing the history; all 7 automated tests pass.
8. I opened the app in Edge and confirmed the seeded lists and booking panel render. I still need to verify the final submit-and-refresh interaction in the browser.

## MyHealthAdvisor feedback

- **Works well:** The homepage explains the all-in-one proposition clearly: tele-consultations, e-pharmacy, and patient records in one service.
- **Works well:** The range of professionals is broad, and chat/video consultations, referrals, and access to consultation history and prescriptions suggest useful continuity of care.
- **Could improve:** Explain the care journey by showing how a consultation can connect to a referral, prescription, pharmacy delivery or pickup, and the patient’s records. A simple flow could make it clearer how these services fit together.
