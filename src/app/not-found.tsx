import { TLink } from "@/components/Curtain";
import Icon from "@/components/Icon";

export default function NotFound() {
  return (
    <main id="top" className="lost">
      <p className="eyebrow">404 · out of distribution</p>
      <h1 className="lost__title">This page isn&rsquo;t in the <em>training data.</em></h1>
      <TLink href="/" label="Home" className="btn btn--solid" data-magnetic="0.25">
        <Icon name="left" /> Back home
      </TLink>
    </main>
  );
}
