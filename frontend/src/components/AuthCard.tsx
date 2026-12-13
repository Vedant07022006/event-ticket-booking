import { ReactNode } from "react";

interface AuthCardProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}

export function AuthCard({
  eyebrow,
  title,
  subtitle,
  footer,
  children,
}: AuthCardProps) {
  return (
    <section className="surface-card auth-layout">
      <div className="auth-header">
        <span className="auth-eyebrow">{eyebrow}</span>
        <h1 className="display-title">{title}</h1>
        <p className="muted-copy">{subtitle}</p>
      </div>
      {children}
      <hr className="ticket-divider" />
      <p className="auth-footer">{footer}</p>
    </section>
  );
}
