// Hexmap

import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

// hex hover animation parameters
const HOVER_SCALE = 1.3;
const HOVER_DURATION = 0.35;

export default function HexMap({occupyHex, attackHex, handleHexClick}) {
    const size = 18;
    const radius = 10;
    const hexes = [];

    const container = useRef(null);
    const hoverRef = useRef(null);
    const [hovered, setHovered] = useState(null);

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
                key: `${q},${r}`,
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

    // animation stuff
    const { contextSafe } = useGSAP({ scope: container });

    // grow animation
    function grow(elem) {
        gsap.to(elem, {
            scale: HOVER_SCALE,
            transformOrigin: '50% 50%',
            duration: HOVER_DURATION,
            ease: 'elastic.out',
        });
    }

    // on hovering a hex
    const handleHover = contextSafe((hex) => {
        // returning to a previously hovered hex before it finished shrinking
        if (hovered?.key === hex.key && hoverRef.current) {
            gsap.killTweensOf(hoverRef.current); // cancel any current animations
            grow(hoverRef.current);
            return;
        }
        setHovered(hex);
    });

    // on unhovering a hex
    const handleUnhover = contextSafe((hex) => {
        if (!hoverRef.current) return;

        gsap.to(hoverRef.current, {
            scale: 1,
            duration: HOVER_DURATION/1.5,
            ease: 'back.in',
		// after animation finishes, if not hovering another hex, set hovered to null;
		// otherwise keep that hex as the one being currently hovered
            onComplete: () => setHovered((currentHex) => (currentHex?.key === hex.key ? null : currentHex)),
        });
    });

    // animating newly hovered hex
    useGSAP(() => {
        if (!hoverRef.current) return;
        grow(hoverRef.current);
    }, { scope: container, dependencies: [hovered?.key] });

    return (
        <div id="hex-map" ref={container}>
            <svg viewBox="0 0 700 650" width="100%">
                {hexes.map(hex => (
                    <polygon
                        key={hex.key}
                        points={hex.points}
                        className={getHexClass(hex.q, hex.r)}
                        data-q={hex.q}
                        data-r={hex.r}
                        onClick={() => handleHexClick(hex.q, hex.r)}
                        onMouseEnter={() => handleHover(hex)}
                        onMouseLeave={() => handleUnhover(hex)}
                    />
                ))}

                {/*
			  we dont actually animate the hexes themselves, instead, an animated
			  copy of the hovered hexes is displayed over the actual hexes
                */}
                {hovered && (
                    <polygon
                        key={hovered.key}
                        ref={hoverRef}
                        points={hovered.points}
                        className={`${getHexClass(hovered.q, hovered.r)} hex-hover`}
                        pointerEvents="none"
                    />
                )}
            </svg>
        </div>
    );
}
