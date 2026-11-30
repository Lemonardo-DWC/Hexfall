// Hexmap

export default function HexMap({occupyHex, attackHex, handleHexClick}) {
    const size = 18;
    const radius = 10;
    const hexes = [];

    // Generate hexagonal board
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

    // Determine the color of each hex
    function getHexClass(q, r) {
        if (occupyHex !== null && q === occupyHex.q && r === occupyHex.r){
            return "hex occupied";
        }

        if (attackHex !== null && q === attackHex.q && r === attackHex.r){
            return "hex attacked";
        }

        return "hex";
    }

    return (
        <div id="hex-map">
            <svg viewBox="0 0 700 650" width="100%">
                {hexes.map(hex => (
                    <polygon
                        key={`${hex.q},${hex.r}`}
                        points={hex.points}
                        className={getHexClass(hex.q, hex.r)}
                        data-q={hex.q}
                        data-r={hex.r}
                        onClick={() => handleHexClick(hex.q, hex.r)}
                    />
                ))}
            </svg>
        </div>
    );
}
