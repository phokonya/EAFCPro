// Harare's transfer ledger. EA's API exposes zero signing/release history —
// like the Trophy Room, this is club knowledge that only the club itself has,
// so it lives here as plain data rather than being derived from any API.
// To report a transfer: append an entry below (or ask to have one added) and
// redeploy — The Harare Times will write the story automatically next time
// an edition is published. No database or admin login needed for a club this size.
//
// type must be "in" (signing) or "out" (departure). fromClub/note are optional.

export const TRANSFERS = [
  // {
  //   id: "signing-2025-fwd",
  //   type: "in",
  //   name: "NewSigning99",
  //   position: "FWD",
  //   fromClub: "Rivals FC",
  //   note: "Pacy forward brought in to add depth up front.",
  // },
];
