# Careflow · Smart Hospital Flow Prototype

A self-contained outpatient operations prototype for lab result notifications, doctor-aware routing, low-bandwidth patient updates, and registration triage. All patient records, queue details, and messages are synthetic; application state is held in memory and resets on refresh.

## Run locally

1. Install Node.js 20.19+ or 22.12+.
2. From this folder, install dependencies and start Vite:

   ```powershell
   npm.cmd install
   npm.cmd run dev
   ```

3. Open the local URL printed by Vite (usually `http://localhost:5173`).

Build a production bundle with `npm.cmd run build`; check lint with `npm.cmd run lint`.

## Try the scenarios

- **Lab ready + doctor away:** select Daniel Mwangi (verified result, doctor in a meeting) or Joseph Kibet, then choose a patient option to wait in the Results Bay, join the policy-enabled cover clinic, or reserve a timed return.
- **Technician verification:** select a processing or delayed sample and choose **Verify result & notify**. This marks it ready and adds an SMS with routing based on the ordering doctor's current status.
- **Emergency call:** select **Simulate emergency** under Doctor availability. The selected doctor is marked away for about 35 minutes and the patient receives an update with options.
- **Doctor status:** change the status selector to Available, In Consultation, In Ward/Surgery, or In Meeting to see routing and estimated waits respond.
- **Feature phone:** open **Patient messages** and send `1` for status, `2` for registry directions, or `3` for registry help in the USSD simulator. The message log records both directions.
- **Registry friction:** open **Registry & triage**, choose a common barrier (missing insurance ID, inactive coverage, billing mismatch, or missing referral), and log the case to see the recommended desk, walking/queue estimates, document checklist, and sent directions.

## Prototype notes

- No hospital, insurer, SMS, or USSD integrations are connected. Notifications are simulated in the interface.
- Queue and return times are illustrative estimates based on queue length and an 8-minute average consultation; they are not guarantees.
- Cover-clinic routing is shown as enabled mock policy and should be confirmed with local clinical governance before real use.
- This is a care-coordination prototype, not a clinical decision-support system.
