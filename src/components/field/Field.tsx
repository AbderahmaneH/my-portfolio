"use client";

import dynamic from "next/dynamic";
import type { FieldProps } from "./LatentField";

/* The particle field brings three.js with it, the largest script on the site. It is
   decoration, so it is loaded as its own chunk and never holds up the page: the text
   is readable and the buttons work before it arrives, and the field fades in when it
   does. (The intro waits for it only as long as the 2.5 s budget allows.) */
const LatentField = dynamic(() => import("./LatentField"), { ssr: false });

export default function Field(props: FieldProps) {
  return <LatentField {...props} />;
}
