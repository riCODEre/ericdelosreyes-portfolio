/**
 * JSON-LD structured data: the Person and WebSite entities for the home page.
 *
 * The escape below is the fixed version from viroFE (P0001): `JSON.stringify`
 * does not escape `<`, `>` or `&`, so a value such as `</script><script>…`
 * would break out of the ld+json block and run. Those three and the two line
 * separators are unicode-escaped; the output stays valid JSON-LD.
 */
import { PERSON, SITE_DESCRIPTION, SITE_NAME, absoluteUrl, siteUrl } from "./site"

type JsonLdNode = Record<string, unknown>

// U+2028 / U+2029 are legal in JSON strings but illegal in a JS string literal;
// built via char code so no literal separator ever sits in this source file.
const LINE_SEP = String.fromCharCode(0x2028)
const PARA_SEP = String.fromCharCode(0x2029)

export function escapeJsonForScript(json: string): string {
  return json
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .split(LINE_SEP)
    .join("\\u2028")
    .split(PARA_SEP)
    .join("\\u2029")
}

const PERSON_ID = `${siteUrl}/#person`
const WEBSITE_ID = `${siteUrl}/#website`

export const siteJsonLd: JsonLdNode = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": PERSON_ID,
      name: PERSON.name,
      givenName: PERSON.givenName,
      familyName: PERSON.familyName,
      jobTitle: PERSON.jobTitle,
      url: siteUrl,
      image: absoluteUrl("/images/DelosReyes.png"),
      sameAs: [...PERSON.sameAs],
    },
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: siteUrl,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      author: { "@id": PERSON_ID },
      publisher: { "@id": PERSON_ID },
    },
  ],
}

/** Server component: emits one `<script type="application/ld+json">` per node. */
export function JsonLd({ graph }: { graph: JsonLdNode | JsonLdNode[] }) {
  const nodes = Array.isArray(graph) ? graph : [graph]
  return (
    <>
      {nodes.map((node, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: escapeJsonForScript(JSON.stringify(node)) }}
        />
      ))}
    </>
  )
}
