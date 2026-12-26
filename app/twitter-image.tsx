import OpengraphImage from "./opengraph-image"
import { PERSON } from "@/lib/site"

/** Same card as the Open Graph image, so X/Twitter shows it too. */
export const alt = `${PERSON.name}, ${PERSON.jobTitle}`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default OpengraphImage
