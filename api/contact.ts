import { handleContact } from "../src/server/contact";

/**
 * /api/contact: the contact form's Vercel Function, the only server code on
 * the site. Everything else is the static export in out/. The work is in
 * src/server/contact.ts.
 *
 * Vercel compiles it with the tsconfig.json nearest to this file, api/
 * tsconfig.json, which makes CommonJS (module "nodenext" in a package with no
 * "type": "module"). The site's own tsconfig makes ES modules for Next.js;
 * compiled with that, the function's extensionless imports cannot be loaded
 * and every request fails. tests/contact-api.spec.ts builds it the same way.
 */
const contact = { fetch: handleContact };

export default contact;
