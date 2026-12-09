import Link from "next/link";

/** Mesmo botão em pílula da landing (.btn), mas com navegação interna do Next. */
export function LinkButton({
  href,
  children,
  variant = "dark",
  block,
  cursor = "shop",
  className = "",
  onClick,
  tabIndex,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "dark" | "light" | "ghost-light" | "ghost";
  block?: boolean;
  cursor?: string;
  className?: string;
  onClick?: () => void;
  tabIndex?: number;
}) {
  const cls = [
    "btn",
    variant === "light" && "btn--light",
    variant === "ghost-light" && "btn--ghost-light",
    variant === "ghost" && "btn--ghost",
    block && "btn--block",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <Link href={href} className={cls} data-cursor={cursor} onClick={onClick} tabIndex={tabIndex}>
      <span className="btn__label">{children}</span>
      <span className="btn__arrow" aria-hidden="true">
        →
      </span>
    </Link>
  );
}
