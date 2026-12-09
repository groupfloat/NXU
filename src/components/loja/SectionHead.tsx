import Link from "next/link";
import { ArrowRight } from "./icons";

export function SectionHead({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="lj-section-head">
      <h2 className="lj-h2">{title}</h2>
      {href && linkLabel ? (
        <Link href={href} className="lj-more">
          {linkLabel} <ArrowRight width={16} height={16} />
        </Link>
      ) : null}
    </div>
  );
}
