import './sky.css';

const CLOUDS = 5;

/** Pixel clouds that drift behind every page. */
export function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      {Array.from({ length: CLOUDS }, (_, i) => (
        <svg key={i} viewBox="0 0 50 15" shapeRendering="crispEdges">
          <path fill="#ffffff" d="M8 0h22v5h12v4h8v6H0V9h2V5h6z" />
          <path fill="#d5eef5" d="M3 13h44v2H3z" />
        </svg>
      ))}
    </div>
  );
}
