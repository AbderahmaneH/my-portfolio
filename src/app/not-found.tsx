import { TLink } from "@/components/Curtain";
import Icon from "@/components/Icon";

export default function NotFound() {
  return (
    <main id="top" className="lost">
      <p className="eyebrow">404</p>
      <h1 className="lost__title">This page <em>doesn&rsquo;t exist.</em></h1>
      <TLink href="/" label="Home" className="btn btn--solid">
        <Icon name="left" /> Back home
      </TLink>
    </main>
  );
}
