// Display the replay of a resolved game
import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import '@/styles/hexmap.css';
import '@/styles/replay.css';

// parameters for reveal animation of game results
const REVEAL_GROUPS = ['.hex.occupied', '.hex.attacked', '.hex.replay-both']; // groups of moves to reveal
const PLAIN = { fill: '#334155', stroke: '#64748b', strokeWidth: 1 };         // plain hex styling, copied from hexmap.css
const REVEAL_SCALE = 0.4;    // scale of a hex at the start of its reveal animation
const REVEAL_DURATION = 0.4; // animation time per hex
const REVEAL_SPREAD = 0.6;   // time window of starting animations for all hexes of a group,
                             // with uniform time delay between all hexes

export default function GameReplay({ replayHexes }) {
    const size = 18;
    const radius = 10;
    const hexes = [];

    const [selectedHex, setSelectedHex] = useState(null);

    const container = useRef(null); // used to define scope for applying animations
    const timeline = useRef(null);  // for keeping a reference on animation 'timeline'

    // animation hook (like useEffect, but gsap's version for animations)
    useGSAP(() => {
        // animation setup
        const tl = gsap.timeline();

        // get non-empty groups of hexes for each selector in REVEAL_GROUPS that are within the container's scope
        const groups = REVEAL_GROUPS
            .map((selector) => gsap.utils.toArray(selector, container.current))
            .filter((group) => group.length > 0);

        // also get the css stylings of each group's hexes, in the same order
        // as groups to be used for revealing the colors later
        const styles = groups.map((group) => {
            const style = getComputedStyle(group[0]);
            return { fill: style.fill, stroke: style.stroke, strokeWidth: style.strokeWidth };
        });

        // at the beginning of the timeline animation sequence, set the coloured hexes to look like plain ones.
        // transformOrigin of 50% 50% animates hexes relative to their own centers
        tl.set(groups.flat(), { ...PLAIN, transformOrigin: '50% 50%' }, 0);

        // animation begin

        // animate each group sequentially
        groups.forEach((group, i) => {
            tl.fromTo(group, { scale: REVEAL_SCALE }, {
                scale: 1,                  // final scale after animation
                ...styles[i],              // hex stylings of the current group
                duration: REVEAL_DURATION,
                ease: 'power2.out',        // animation curve

                // hexes are animated in random order
                stagger: { amount: REVEAL_SPREAD, from: 'random' },
                immediateRender: false,    // apply the initial values of hexes only when the tweens of their group start
            }, i === 0 ? 0.2 : '-=0.1');   // short pause before first group; later groups slightly overlap the previous
        });

        // keep a reference of this timeline to replay itself later
        timeline.current = tl;
    }, { scope: container, dependencies: [replayHexes] });

    // replay the timeline animation sequence
    function replay() {
        timeline.current?.restart();
    }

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
        <div id="game-replay" ref={container}>
            <div id="replay-controls">
                <p>Click a hex to view its details.</p>
                <button type="button" onClick={replay}>Replay</button>
            </div>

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
