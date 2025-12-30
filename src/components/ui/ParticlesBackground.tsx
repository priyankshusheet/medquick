
import React, { useCallback } from 'react';
import Particles from "react-particles";
import { loadSlim } from "tsparticles-slim";
import type { Engine } from "tsparticles-engine";

type ParticlesBackgroundProps = {
  variant?: 'default' | 'dense' | 'bubbles';
};

const ParticlesBackground: React.FC<ParticlesBackgroundProps> = ({ variant = 'default' }) => {
  const particlesInit = useCallback(async (engine: Engine) => {
    await loadSlim(engine);
  }, []);

  const getConfig = () => {
    switch (variant) {
      case 'dense':
        return {
          particles: {
            number: { value: 100, density: { enable: true, value_area: 800 } },
            color: { value: "#6BBE9C" },
            shape: { type: "circle" },
            opacity: { value: 0.5, random: true },
            size: { value: 3, random: true },
            move: {
              enable: true,
              speed: 1,
              direction: "none" as const,
              random: true
            }
          }
        };
      case 'bubbles':
        return {
          particles: {
            number: { value: 20, density: { enable: true, value_area: 1000 } },
            color: { value: "#232337" },
            shape: { type: "circle" },
            opacity: { value: 0.8, random: false },
            size: { value: 8, random: true, anim: { enable: true, speed: 2 } },
            move: {
              enable: true,
              speed: 2,
              direction: "none" as const,
              random: true,
              out_mode: "bounce" as const
            }
          }
        };
      default:
        return {
          particles: {
            number: { value: 40, density: { enable: true, value_area: 1200 } },
            color: { value: ["#6BBE9C", "#4a9d7e", "#232337"] },
            shape: { type: "circle" },
            opacity: { value: 0.6, random: true },
            size: { value: 2, random: true },
            move: {
              enable: true,
              speed: 1.5,
              direction: "none" as const,
              random: false,
              straight: false,
              out_mode: "out" as const,
              bounce: false,
              attract: { enable: false, rotateX: 600, rotateY: 1200 }
            },
            links: {
              enable: true,
              distance: 150,
              color: "#6BBE9C",
              opacity: 0.2,
              width: 1
            }
          }
        };
    }
  };

  return (
    <Particles
      id="tsparticles"
      init={particlesInit}
      options={getConfig()}
      className="absolute top-0 left-0 w-full h-full -z-10"
    />
  );
};

export default ParticlesBackground;
