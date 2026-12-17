export default function Home() {
  return (
    <main style={{ minHeight: '100vh', padding: '32px 20px', maxWidth: 900, margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <strong style={{ letterSpacing: 3, color: '#ff4b36' }}>FURIOUS DRIVE</strong>
        <span style={{ fontSize: 12, color: '#aab5c7' }}>EARLY DEVELOPMENT BUILD</span>
      </header>
      <section style={{ padding: '12vh 0 8vh' }}>
        <p style={{ color: '#ff654f', fontWeight: 700, letterSpacing: 4 }}>OWN THE ROAD</p>
        <h1 style={{ fontSize: 'clamp(42px, 9vw, 82px)', lineHeight: .98, margin: '16px 0' }}>
          RACE BEYOND<br />THE LIMIT.
        </h1>
        <p style={{ maxWidth: 560, color: '#b8c2d2', lineHeight: 1.7 }}>
          FURIOUS DRIVE is under construction. This first project build establishes the
          website and secure connection point for the game database.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
          <a href="/api/health" style={{ background: '#ff4b36', color: 'white', padding: '14px 20px', borderRadius: 8, textDecoration: 'none', fontWeight: 700 }}>
            TEST DATABASE CONNECTION
          </a>
          <span style={{ padding: '14px 4px', color: '#9ba8bc', fontSize: 13 }}>3D racing, garage and wallet modules coming next</span>
        </div>
      </section>
      <section style={{ border: '1px solid #293449', borderRadius: 16, padding: 20, background: 'rgba(15,22,35,.8)' }}>
        <h2 style={{ marginTop: 0 }}>Development roadmap</h2>
        <ul style={{ color: '#b8c2d2', lineHeight: 2 }}>
          <li>3D driving and landscape controls</li>
          <li>Cars, garage and upgrades</li>
          <li>Player accounts and username leaderboard</li>
          <li>Game Coins, Cash Coins and secure redemption</li>
          <li>Missions, tournaments and withdrawal review</li>
        </ul>
      </section>
      <footer style={{ color: '#738096', fontSize: 12, marginTop: 36 }}>FURIOUS DRIVE • Development build</footer>
    </main>
  );
}
