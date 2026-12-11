export default function Loading() {
  return (
    <main className="page-skeleton" role="status" aria-label="Chargement">
      <div className="skeleton-banner">
        <div className="container">
          <div className="skeleton skeleton-breadcrumb" />
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-subtitle" />
        </div>
      </div>

      <div className="container skeleton-content">
        <div className="skeleton-filters">
          <div className="skeleton" />
          <div className="skeleton" />
        </div>

        <div className="skeleton-grid">
          {[1, 2, 3, 4].map(i => (
            <div className="skeleton-card" key={i}>
              <div className="skeleton skeleton-small" />
              <div className="skeleton skeleton-route" />
              <div className="skeleton skeleton-text" />
              <div className="skeleton skeleton-text short" />
              <div className="skeleton skeleton-button" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
