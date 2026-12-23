import { handleContact } from "../src/server/contact";

/**
 * /api/contact: the contact form's Vercel Function, the only server code on
 * the site. Everything else is the static export in out/. The work is in
 * src/server/contact.ts.
 */
const contact = { fetch: handleContact };

export default contact;
