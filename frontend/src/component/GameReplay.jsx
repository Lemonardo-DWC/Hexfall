// Display the replay of a resolved game
import { useState } from 'react';
import '@/styles/hexmap.css';
import '@/styles/replay.css';

export default function GameReplay({ replayHexes }) {
    const size = 18;
    const radius = 10;
    const hexes = [];

    const [selectedHex, setSelectedHex] = useState(null);

    // Generate hexagonal board - AI-assisted
    for (let q = -radius; q <= radius; q++) {
        for (let r = -radius; r <= radius; r++) {
            if (Math.abs(q + r) > radius) {
                continue;
            }

            const x = 350 + size * Math.sqrt(3) * (q + r / 2);
            const y = 325 + size * 1.5 * r;

            const points = [];

            for (let i = 0; i < 6; i++) {
                const angle = Math.PI / 180 * (60 * i - 30);
                const px = x + size * Math.cos(angle);
                const py = y + size * Math.sin(angle);

                points.push(`${px},${py}`);
            }

            hexes.push({
                q: q,
                r: r,
                points: points.join(" ")
            });
        }
    }

    // Find the replay data for a hex
    function getHexData(q, r) {
        for (const hex of replayHexes) {
            if (hex.q === q && hex.r === r) {
                return hex;
            }
        }

        return {
            q: q,
            r: r,
            occupants: 0,
            attacks: 0
        };
    }

    // Determine the color of each hex
    function getHexClass(q, r) {
        const hex = getHexData(q, r);

        if (hex.occupants > 0 && hex.attacks > 0) {
            return "hex replay-both";
        }

        if (hex.occupants > 0) {
            return "hex occupied";
        }

        if (hex.attacks > 0) {
            return "hex attacked";
        }

        return "hex";
    }

    // Display the information of the selected hex
    function selectHex(q, r) {
        setSelectedHex(getHexData(q, r));
    }

    return (
        <div id="game-replay">
            <h3>Game Replay</h3>

            <p>Click a hex to view its details.</p>

            <div id="replay-map">
                <svg viewBox="0 0 700 650" width="100%">
                    {hexes.map(hex => (
                        <polygon
                            key={`${hex.q},${hex.r}`}
                            points={hex.points}
                            className={getHexClass(hex.q, hex.r)}
                            onClick={() => selectHex(hex.q, hex.r)}
                        />
                    ))}
                </svg>
            </div>

            <div id="replay-legend">
                <span>
                    <span className="replay-color replay-occupied"></span>
                    Occupied
                </span>

                <span>
                    <span className="replay-color replay-attacked"></span>
                    Attacked
                </span>

                <span>
                    <span className="replay-color replay-combined"></span>
                    Both
                </span>
            </div>

            {selectedHex !== null && (
                <div id="replay-hex-details">
                    <h4>Selected Hex</h4>

                    <div id="replay-hex-stats">
                        <p>Occupants: <strong>{selectedHex.occupants}</strong></p>
                        <p>Attacks: <strong>{selectedHex.attacks}</strong></p>
                    </div>
                </div>
            )}
        </div>
    );
}