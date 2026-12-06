// Fondo "slime": manchas blancas que se deforman sin parar y, gracias al
// filtro SVG "goo", se estiran y se funden entre sí como lava pegajosa
// cuando se acercan.
const blobs = ['s1', 's2', 's3', 's4', 's5', 's6'];

export default function Background() {
  return (
    <div className="bg" aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <filter id="goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="18" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -11"
            />
          </filter>
        </defs>
      </svg>
      <div className="goo-layer">
        {blobs.map((b) => <div key={b} className={`slime ${b}`} />)}
      </div>
    </div>
  );
}
