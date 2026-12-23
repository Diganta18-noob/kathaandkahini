export function StudioHeader({ children }: { children: React.ReactNode }) {
  return <header className="studio-header"><div className="wrap">
    <a className="wordmark" href="/"><img src="/assets/logo.svg" width="36" height="36" alt="" />Katha &amp; Kahini</a>
    <nav aria-label="Studio">{children}</nav>
  </div></header>;
}
