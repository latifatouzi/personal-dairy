const colors = [
  { name: 'Baby pink', value: '#F6C9D5' },
  { name: 'Blush pink', value: '#FBE8EC' },
  { name: 'Cream', value: '#FFF9F2' },
  { name: 'Lavender', value: '#DCD2F5' },
  { name: 'Pastel peach', value: '#F8D9C5' },
  { name: 'Soft brown', value: '#725765' },
]

function App() {
  return (
    <div className="container" style={{ paddingTop: '40px' }}>
      <h1>Life Archive 🎀</h1>
      <p className="handwritten">my little corner of the world...</p>

      <div className="card" style={{ margin: '24px 0' }}>
        <h2>Typography</h2>
        <p>Titles use Playfair Display. This text uses Quicksand.</p>
        <button className="btn btn-primary">Write today's entry</button>{' '}
        <button className="btn btn-secondary">Open a letter</button>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        {colors.map((color) => (
          <div key={color.name} className="card" style={{ padding: '16px', textAlign: 'center' }}>
            <div
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: color.value,
                border: '2px solid #FFFFFF',
                margin: '0 auto 8px',
              }}
            />
            <small>{color.name}</small>
          </div>
        ))}
      </div>
    </div>
  )
}

export default App