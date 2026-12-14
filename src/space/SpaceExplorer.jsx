import { useEffect, useRef, useState } from 'react';
import { destinations } from './destinations';
import { launchFlight } from './flight';
import './space.css';

export function PlanetSlot({ index }) {
  const planet = destinations[index];
  return (
    <figure className="space-planet" aria-label={`${planet.name} y sus lunas: ${planet.moons.join(', ')}`} style={{ '--planet-color': planet.detail, '--planet-shadow': planet.base }}>
      <div className="space-planet-surface" data-space-planet={index} aria-hidden="true" />
    </figure>
  );
}

export function SpaceExplorer() {
  const host = useRef(null);
  const pointer = useRef(null);
  const input = useRef({ x: 0, y: 0 });
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const [failed, setFailed] = useState(false);
  const [showControls, setShowControls] = useState(true);

  useEffect(() => {
    if (failed) return undefined;
    return launchFlight({ host: host.current, input, onFailure: () => setFailed(true) });
  }, [failed]);

  useEffect(() => {
    if (!showControls) return undefined;
    const timeout = window.setTimeout(() => setShowControls(false), 3000);
    return () => window.clearTimeout(timeout);
  }, [showControls]);

  function updateStick(event) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const radius = bounds.width * 0.32;
    const x = (event.clientX - bounds.left - bounds.width / 2) / radius;
    const y = (event.clientY - bounds.top - bounds.height / 2) / radius;
    const magnitude = Math.max(1, Math.hypot(x, y));
    input.current.x = x / magnitude;
    input.current.y = -y / magnitude;
    setStick({ x: x / magnitude * radius, y: y / magnitude * radius });
  }

  function releaseStick(event) {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    input.current.x = 0;
    input.current.y = 0;
    setStick({ x: 0, y: 0 });
  }

  return (
    <>
      <div className="space-canvas" ref={host} aria-hidden="true" />
      {!failed && showControls && (
        <aside className="space-controls" aria-label="Controles de la nave">
          <div className="space-controls-copy">
            <h2>Controles de la nave</h2>
            <p className="space-desktop-help">Usá las flechas para volar.</p>
            <p className="space-touch-help">Arrastrá el joystick para volar.</p>
          </div>
          <div className="space-controls-keys" aria-hidden="true">
            <kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd>
          </div>
          <div className="space-controls-stick" aria-hidden="true"><span /></div>
          <div className="space-controls-footer">
            <p>Acercate a un planeta para aterrizar. Soltá el control y volvé a moverlo para despegar.</p>
            <button type="button" onClick={() => setShowControls(false)}>Entendido</button>
          </div>
        </aside>
      )}
      {!failed && (
        <div className="space-joystick" role="group" aria-label="Control táctil de la nave"
          onPointerDown={(event) => {
            if (pointer.current !== null) return;
            pointer.current = event.pointerId;
            event.currentTarget.setPointerCapture(event.pointerId);
            updateStick(event);
          }}
          onPointerMove={(event) => { if (pointer.current === event.pointerId) updateStick(event); }}
          onPointerUp={releaseStick} onPointerCancel={releaseStick} onLostPointerCapture={releaseStick}>
          <span aria-hidden="true" style={{ transform: 'translate(' + stick.x + 'px, ' + stick.y + 'px)' }} />
        </div>
      )}
    </>
  );
}
